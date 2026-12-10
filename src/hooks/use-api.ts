"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LOCALE_COOKIE, isLocale, type Locale } from "@/i18n/config";
import { useI18n, withLang } from "@/i18n/client";

function currentLocale(): Locale {
  const m = typeof document === "undefined" ? null : document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([a-z]{2})`));
  return isLocale(m?.[1]) ? m[1] : "es";
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

/** Calls our API with the interface language appended (localized explanations, cached per language). */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(withLang(url, currentLocale()), init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.code && data.code !== "invalid" ? data.code : (data.error ?? "request_failed"), res.status, data.code);
  return data as T;
}

/** Fetch JSON from our API with loading / error state. `url = null` skips the request. */
export function useApi<T>(url: string | null) {
  const { locale } = useI18n();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!url) return;
    const ctrl = new AbortController();
    // Fetch lifecycle: mark loading before the request to the API (external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    api<T>(url, { signal: ctrl.signal })
      .then((d) => setData(d))
      .catch((e) => {
        if ((e as Error).name !== "AbortError") setError(e instanceof ApiError ? e : new ApiError("network", 0));
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
    // locale: refetch localized text after a language switch
  }, [url, nonce, locale]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return { data, error, loading: loading && Boolean(url), retry };
}

interface PageShape<I> {
  items: I[];
  page: number;
  hasMore: boolean;
  totalResults: number;
}

/** Paginated list ("Cargar más") built on top of an URL factory. */
export function usePaged<I extends { ref: string }>(makeUrl: ((page: number) => string) | null, rawKey: string) {
  const { locale } = useI18n();
  const key = `${rawKey}|${locale}`;
  const [items, setItems] = useState<I[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const makeRef = useRef(makeUrl);
  useLayoutEffect(() => {
    makeRef.current = makeUrl;
  });
  const reqId = useRef(0);

  const load = useCallback(async (p: number, reset: boolean) => {
    const mk = makeRef.current;
    if (!mk) return;
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await api<PageShape<I>>(mk(p));
      if (id !== reqId.current) return;
      setItems((prev) => {
        const base = reset ? [] : prev;
        const seen = new Set(base.map((x) => x.ref));
        return [...base, ...data.items.filter((x) => !seen.has(x.ref))];
      });
      setPage(p);
      setHasMore(data.hasMore);
      setTotal(data.totalResults);
    } catch (e) {
      if (id === reqId.current) setError(e instanceof ApiError ? e : new ApiError("network", 0));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // New query → reset the list, then fetch page 1.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems([]);
    setHasMore(false);
    setTotal(0);
    if (makeRef.current) load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return {
    items, loading, error, hasMore, total,
    loadMore: () => load(page + 1, false),
    retry: () => load(items.length ? page + 1 : 1, items.length === 0),
  };
}
