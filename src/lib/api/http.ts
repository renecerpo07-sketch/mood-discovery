import "server-only";

/**
 * Resilient HTTP layer used by every catalog provider:
 * - in-memory TTL cache (per server instance) + Next fetch revalidation
 * - per-host concurrency limit (simple request control)
 * - retries with exponential backoff on 429/5xx/network errors (honours Retry-After)
 * - timeout
 */

export class ProviderError extends Error {
  constructor(
    message: string,
    public provider: string,
    public status?: number,
    public code: "not_configured" | "upstream" | "rate_limited" | "not_found" | "timeout" = "upstream",
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

interface CacheEntry {
  expires: number;
  value: unknown;
}

const MAX_CACHE = 500;
const cache = new Map<string, CacheEntry>();

function cacheGet<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  // LRU refresh
  cache.delete(key);
  cache.set(key, hit);
  return hit.value as T;
}

function cacheSet(key: string, value: unknown, ttlMs: number) {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expires: Date.now() + ttlMs });
}

/** Per-host semaphore: at most N in-flight requests per provider host. */
const inFlight = new Map<string, number>();
const waiters = new Map<string, Array<() => void>>();
const MAX_CONCURRENT = 6;

async function acquire(host: string) {
  const n = inFlight.get(host) ?? 0;
  if (n < MAX_CONCURRENT) {
    inFlight.set(host, n + 1);
    return;
  }
  await new Promise<void>((resolve) => {
    const list = waiters.get(host) ?? [];
    list.push(resolve);
    waiters.set(host, list);
  });
  inFlight.set(host, (inFlight.get(host) ?? 0) + 1);
}

function release(host: string) {
  inFlight.set(host, Math.max(0, (inFlight.get(host) ?? 1) - 1));
  const next = waiters.get(host)?.shift();
  if (next) next();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface FetchJsonOptions {
  provider: string;
  headers?: Record<string, string>;
  method?: "GET" | "POST";
  body?: string;
  /** Cache time-to-live in seconds (0 = no cache). */
  ttl?: number;
  retries?: number;
  timeoutMs?: number;
  /** Throw (a ProviderError) for error payloads sent with HTTP 200, before anything is cached. */
  check?: (json: unknown) => void;
  /** Also use the persistent Next fetch cache (default true). In-memory caching always applies. */
  nextCache?: boolean;
}

export async function fetchJson<T>(url: string, opts: FetchJsonOptions): Promise<T> {
  const { provider, headers, method = "GET", body, ttl = 600, retries = 2, timeoutMs = 9000, check, nextCache = true } = opts;
  const key = method === "GET" ? url : "";
  if (key && ttl > 0) {
    const hit = cacheGet<T>(key);
    if (hit !== undefined) return hit;
  }

  const host = new URL(url).host;
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= retries) {
    await acquire(host);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        headers: { Accept: "application/json", ...headers },
        body,
        signal: controller.signal,
        ...(method === "GET" && ttl > 0 && nextCache ? { next: { revalidate: ttl } } : { cache: "no-store" as const }),
      });

      if (res.status === 404) throw new ProviderError("No encontrado", provider, 404, "not_found");

      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get("retry-after"));
        lastError = new ProviderError(
          res.status === 429 ? "Límite de solicitudes alcanzado" : `Error del proveedor (${res.status})`,
          provider,
          res.status,
          res.status === 429 ? "rate_limited" : "upstream",
        );
        if (attempt < retries) {
          const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 5000) : 300 * 2 ** attempt;
          await sleep(wait);
          attempt++;
          continue;
        }
        throw lastError;
      }

      if (!res.ok) {
        throw new ProviderError(`Error del proveedor (${res.status})`, provider, res.status);
      }

      const json = (await res.json()) as T;
      check?.(json);
      if (key && ttl > 0) cacheSet(key, json, ttl * 1000);
      return json;
    } catch (err) {
      if (err instanceof ProviderError && (err.code === "not_found" || (err.status && err.status < 500 && err.status !== 429))) {
        throw err;
      }
      lastError =
        err instanceof ProviderError
          ? err
          : new ProviderError(
              (err as Error)?.name === "AbortError" ? "Tiempo de espera agotado" : "Error de red",
              provider,
              undefined,
              (err as Error)?.name === "AbortError" ? "timeout" : "upstream",
            );
      if (attempt >= retries) throw lastError;
      await sleep(300 * 2 ** attempt);
      attempt++;
    } finally {
      clearTimeout(timer);
      release(host);
    }
  }
  throw lastError;
}

/** Memoize any async computation in the same TTL cache (used for composed results). */
export async function memo<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
  const hit = cacheGet<T>(`memo:${key}`);
  if (hit !== undefined) return hit;
  const value = await fn();
  cacheSet(`memo:${key}`, value, ttlSeconds * 1000);
  return value;
}
