import { ArrowRight, Clock3, MoreHorizontal, Plus, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface SectionConfig {
  title: string;
  eyebrow: string;
  description: string;
  action: string;
  columns: string[];
  rows: string[][];
  rowHrefs?: string[];
  stats?: [string, string, string][];
}

const defaultStats: [string, string, string][] = [
  ["In this workspace", "12", "Illustrative items"],
  ["Needs attention", "01", "Across all statuses"],
  ["Last updated", "Just now", "Preview workspace"],
];

const badgeTone: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  open: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  resolved: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  closed: "bg-muted text-muted-foreground",
  draft: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
  published: "bg-brand/10 text-brand",
  healthy: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  watch: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

export function GenericSection({ config }: { config: SectionConfig }) {
  const stats = config.stats ?? defaultStats;
  return (
    <div className="space-y-6">
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button variant="brand" size="sm">
            <Plus size={16} /> {config.action}
          </Button>
        }
      />
      <p className="text-muted-foreground -mt-4 text-xs font-medium tracking-wide uppercase">
        {config.eyebrow} · Workspace
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value, hint]) => (
          <Card key={label} className="gap-1 py-4 shadow-sm">
            <CardContent>
              <span className="text-muted-foreground text-sm">{label}</span>
              <b className="mt-1 block text-2xl font-semibold tracking-tight">{value}</b>
              <small className="text-muted-foreground">{hint}</small>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <label className="relative min-w-[200px] flex-1">
            <Search size={15} className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
            <Input
              className="pl-9"
              placeholder={`Search ${config.title.toLowerCase()}`}
            />
          </label>
          <Button variant="outline" size="sm">
            <SlidersHorizontal size={14} /> Filters
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="More options">
            <MoreHorizontal size={18} />
          </Button>
        </div>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                {config.columns.map((col) => (
                  <TableHead key={col} className="first:pl-4 last:pr-4">
                    {col}
                  </TableHead>
                ))}
                <TableHead className="w-8 pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {config.rows.map((row, i) => {
                const href = config.rowHrefs?.[i] ?? "/app";
                return (
                  <TableRow key={`${row[0]}-${i}`} className="group">
                    {row.map((item, index) => {
                      const isBadge = index === row.length - 1;
                      const toneKey = item.toLowerCase().replace(/\s/g, "-");
                      return (
                        <TableCell key={`${item}-${index}`} className="first:pl-4">
                          {isBadge ? (
                            <Badge
                              variant="secondary"
                              className={cn(badgeTone[toneKey])}
                            >
                              {item}
                            </Badge>
                          ) : (
                            <Link href={href} className={index === 0 ? "font-medium hover:underline" : undefined}>
                              {item}
                            </Link>
                          )}
                        </TableCell>
                      );
                    })}
                    <TableCell className="pr-4">
                      <Link href={href} aria-label="Open record">
                        <ArrowRight size={14} className="text-muted-foreground group-hover:text-foreground" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className="text-muted-foreground justify-between border-t py-3 text-sm">
          <span>
            Showing <b className="text-foreground">{config.rows.length}</b> illustrative records
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 size={13} /> Preview data
          </span>
        </CardFooter>
      </Card>

      <div className="bg-muted/50 text-muted-foreground flex gap-3 rounded-xl border border-border px-4 py-3 text-sm">
        <span className="bg-brand/10 text-brand grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold">
          i
        </span>
        <span>
          This is a UI preview. Live {config.title.toLowerCase()} data and actions will be connected to the Kora CX API in a later phase.
        </span>
      </div>
    </div>
  );
}
