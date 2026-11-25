"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/console/empty-state";
import { Badge } from "@/components/ui/badge";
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
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((column) => {
        const value = column.searchValue?.(row);
        return value?.toLowerCase().includes(q);
      }),
    );
  }, [columns, query, rows]);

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
        {toolbar}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : !rows.length ? (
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
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  completed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  succeeded: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  active: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  final: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  in_progress: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  executing: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  pending_approval: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  draft: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  abandoned: "border-slate-400/40 bg-slate-500/10 text-slate-600 dark:text-slate-300",
  failed: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  rejected: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};

/** Human label + colour tone for a raw backend status. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_TONE[status])}>
      {humanize(status)}
    </Badge>
  );
}
