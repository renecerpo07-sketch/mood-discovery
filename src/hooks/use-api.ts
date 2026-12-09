"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "No se pudo completar la solicitud", res.status, data.code);
  return data as T;
}

/** Fetch JSON from our API with loading / error state. `url = null` skips the request. */
export function useApi<T>(url: string | null) {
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
        if ((e as Error).name !== "AbortError") setError(e instanceof ApiError ? e : new ApiError("Error de red", 0));
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [url, nonce]);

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
export function usePaged<I extends { ref: string }>(makeUrl: ((page: number) => string) | null, key: string) {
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
      if (id === reqId.current) setError(e instanceof ApiError ? e : new ApiError("Error de red", 0));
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
