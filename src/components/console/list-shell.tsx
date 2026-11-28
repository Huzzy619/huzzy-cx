"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { EmptyState } from "@/components/console/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { humanize } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ListColumn<T> = {
  key: string;
  header: string;
  className?: string;
  sticky?: boolean;
  cell: (row: T) => React.ReactNode;
  searchValue?: (row: T) => string;
};

/** Server paging and search (CMP-30/34): totals and pages come from the API, never from rows.length. */
export type ListServerMode = {
  total: number;
  page: number;
  pageSize: number;
  query: string;
  onPageChange: (page: number) => void;
  onQueryChange: (query: string) => void;
  /** Plural noun for the count, e.g. "customers". */
  noun: string;
  /** When the endpoint can't search, the box filters only the rows on this page. */
  searchesServer?: boolean;
};

export function ListShell<T extends { id: string }>({
  columns,
  rows,
  loading,
  error,
  rowHref,
  emptyTitle,
  emptyDescription,
  emptyAction,
  searchPlaceholder = "Search…",
  toolbar,
  className,
  server,
}: {
  columns: ListColumn<T>[];
  rows: T[];
  loading?: boolean;
  error?: string;
  rowHref?: (row: T) => string;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  searchPlaceholder?: string;
  toolbar?: React.ReactNode;
  className?: string;
  server?: ListServerMode;
}) {
  const serverSearch = Boolean(server?.searchesServer);
  const [query, setQuery] = useState(serverSearch ? (server?.query ?? "") : "");

  // Server search: debounce typing, then write it to the URL (which reloads the page of results).
  useEffect(() => {
    if (!serverSearch || !server) return;
    if (query === server.query) return;
    const timer = window.setTimeout(() => server.onQueryChange(query), 300);
    return () => window.clearTimeout(timer);
  }, [query, server, serverSearch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || serverSearch) return rows;
    return rows.filter((row) =>
      columns.some((column) => {
        const value = column.searchValue?.(row);
        return value?.toLowerCase().includes(q);
      }),
    );
  }, [columns, query, rows, serverSearch]);

  const from = server ? (server.page - 1) * server.pageSize + (rows.length ? 1 : 0) : 0;
  const to = server ? (server.page - 1) * server.pageSize + rows.length : 0;
  const lastPage = server ? Math.max(1, Math.ceil(server.total / server.pageSize)) : 1;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            size={15}
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9"
            aria-label={searchPlaceholder}
          />
        </div>
        <div className="flex items-center gap-3">
          {server && !loading ? (
            <span data-cy="list-total" className="text-muted-foreground text-sm tabular-nums">
              {server.total.toLocaleString()} {server.noun}
            </span>
          ) : null}
          {toolbar}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : !rows.length && !(server && server.query) ? (
          <div className="p-4">
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              action={emptyAction}
              className="border-0 py-10"
            />
          </div>
        ) : !filtered.length ? (
          <div className="p-4">
            <EmptyState
              title="No matches"
              description={`Nothing matched “${query.trim()}”. Try a different search.`}
              className="border-0 py-10"
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={cn(
                      column.sticky && "bg-card sticky left-0 z-10",
                      column.className,
                    )}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => {
                const href = rowHref?.(row);
                return (
                  <TableRow key={row.id} className={href ? "hover:bg-muted/40" : undefined}>
                    {columns.map((column, index) => {
                      const content = column.cell(row);
                      const isFirst = index === 0 && href;
                      return (
                        <TableCell
                          key={column.key}
                          className={cn(
                            column.sticky && "bg-card sticky left-0",
                            column.className,
                          )}
                        >
                          {isFirst ? (
                            <Link href={href} className="font-medium text-foreground hover:underline">
                              {content}
                            </Link>
                          ) : (
                            content
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {server && server.total > server.pageSize ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground tabular-nums" data-cy="list-range">
            Showing {from.toLocaleString()}–{to.toLocaleString()} of {server.total.toLocaleString()}
          </span>
          <div className="flex gap-2">
            <Button
              data-cy="list-prev"
              variant="outline"
              size="sm"
              disabled={loading || server.page <= 1}
              onClick={() => server.onPageChange(server.page - 1)}
            >
              Previous
            </Button>
            <Button
              data-cy="list-next"
              variant="outline"
              size="sm"
              disabled={loading || server.page >= lastPage}
              onClick={() => server.onPageChange(server.page + 1)}
            >
              Next
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  completed: "border-verified/30 bg-verified-bg text-verified",
  succeeded: "border-verified/30 bg-verified-bg text-verified",
  active: "border-verified/30 bg-verified-bg text-verified",
  final: "border-verified/30 bg-verified-bg text-verified",
  approved: "border-verified/30 bg-verified-bg text-verified",
  acknowledged: "border-verified/30 bg-verified-bg text-verified",
  disputed: "border-degraded/40 bg-degraded-bg text-degraded",
  in_progress: "border-info/30 bg-info-bg text-info",
  executing: "border-info/30 bg-info-bg text-info",
  pending_approval: "border-degraded/40 bg-degraded-bg text-degraded",
  draft: "border-degraded/40 bg-degraded-bg text-degraded",
  abandoned: "border-border bg-muted text-muted-foreground",
  failed: "border-critical/30 bg-critical-bg text-critical",
  rejected: "border-critical/30 bg-critical-bg text-critical",
};

/** Human label + colour tone for a raw backend status. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_TONE[status])}>
      {humanize(status)}
    </Badge>
  );
}
