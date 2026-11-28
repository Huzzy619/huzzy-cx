"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { tenantPageWithTotal } from "@/lib/api";

export type ServerListState<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  query: string;
  loading: boolean;
  error: string;
  setPage: (page: number) => void;
  setQuery: (query: string) => void;
  reload: () => void;
};

/**
 * One page of a server list (CMP-30/32/34): page and search live in the URL, totals come from the server,
 * and a changed search returns to page 1. `searchParam` is the API's query parameter (omit when the
 * endpoint has no server search; the query is then not sent).
 */
export function useServerList<T>(
  path: string,
  { pageSize = 25, searchParam, errorMessage = "Could not load this list. Try again in a moment." }: {
    pageSize?: number;
    searchParam?: string;
    errorMessage?: string;
  } = {},
): ServerListState<T> {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = params.get("q") ?? "";

  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const latest = useRef(0);
  const reload = useCallback(() => setNonce((n) => n + 1), []);

  const writeParams = useCallback(
    (next: { page?: number; q?: string }) => {
      const search = new URLSearchParams(params.toString());
      if (next.page !== undefined) {
        if (next.page <= 1) search.delete("page");
        else search.set("page", String(next.page));
      }
      if (next.q !== undefined) {
        if (next.q) search.set("q", next.q);
        else search.delete("q");
      }
      const qs = search.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    const request = ++latest.current;
    setLoading(true);
    const search = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
    if (searchParam && query.trim()) search.set(searchParam, query.trim());
    const separator = path.includes("?") ? "&" : "?";
    tenantPageWithTotal<T>(`${path}${separator}${search.toString()}`)
      .then((result) => {
        if (request !== latest.current) return;
        setRows(result.items);
        setTotal(result.total);
        setError("");
      })
      .catch(() => {
        if (request === latest.current) setError(errorMessage);
      })
      .finally(() => {
        if (request === latest.current) setLoading(false);
      });
  }, [path, page, pageSize, query, searchParam, errorMessage, nonce]);

  return {
    rows,
    total,
    page,
    pageSize,
    query,
    loading,
    error,
    setPage: (next) => writeParams({ page: next }),
    setQuery: (next) => writeParams({ q: next, page: 1 }),
    reload,
  };
}
