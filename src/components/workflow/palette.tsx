"use client";

import { Plus, Search, ShieldCheck } from "lucide-react";
import { forwardRef, useMemo, useState } from "react";

import { LIVE_KINDS } from "@/components/workflow/inspector";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { nodeKindMeta, nodeKinds, type NodeKind } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

const GROUPS = ["Flow", "Conversation", "Logic", "Actions"] as const;

/**
 * Step library (DAG-23): search filters; ↑/↓ moves the highlight and Enter adds the highlighted step at the
 * centre of the view, connected to the selected step when that is valid. Click adds after the selection;
 * drag drops it where you let go.
 */
export const StepPalette = forwardRef<
  HTMLInputElement,
  {
    disabled: boolean;
    onAdd: (kind: NodeKind) => void;
    onKeyboardAdd: (kind: NodeKind) => void;
  }
>(function StepPalette({ disabled, onAdd, onKeyboardAdd }, searchRef) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Keep group order so the highlight moves in reading order.
    return GROUPS.flatMap((group) =>
      nodeKinds
        .filter((meta) => meta.group === group)
        .filter((meta) => !q || `${meta.label} ${meta.description} ${meta.kind}`.toLowerCase().includes(q))
        .map((meta) => meta.kind),
    );
  }, [query]);
  const highlighted = visible[Math.min(active, Math.max(0, visible.length - 1))];

  return (
    <Card data-cy="step-library" className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b px-4 py-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wide">STEPS</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        <div className="relative">
          <Search size={13} className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" aria-hidden />
          <Input
            ref={searchRef}
            data-cy="library-search"
            value={query}
            disabled={disabled}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(index + 1, visible.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(index - 1, 0));
              } else if (event.key === "Enter" && highlighted) {
                event.preventDefault();
                onKeyboardAdd(highlighted);
              } else if (event.key === "Escape") {
                setQuery("");
                (event.target as HTMLInputElement).blur();
              }
            }}
            placeholder="Search steps… ( / )"
            aria-label="Search steps"
            className="h-8 pl-8 text-xs"
          />
        </div>
        <p className="text-muted-foreground text-xs">
          Click to add after the selected step, drag onto the canvas, or type and press Enter.
        </p>
        {visible.length === 0 ? <p className="text-muted-foreground text-xs">No step matches “{query}”.</p> : null}
        {GROUPS.map((group) => {
          const kinds = visible.filter((kind) => nodeKindMeta(kind).group === group);
          if (!kinds.length) return null;
          return (
            <div key={group} className="space-y-1.5" aria-label={group}>
              <p className="text-muted-foreground text-2xs font-semibold tracking-wide uppercase">{group}</p>
              {kinds.map((kind) => {
                const meta = nodeKindMeta(kind);
                const isActive = query.trim() !== "" && kind === highlighted;
                return (
                  <button
                    key={kind}
                    id={`palette-${kind}`}
                    type="button"
                    aria-current={isActive || undefined}
                    data-cy={`add-${kind}`}
                    data-active={isActive || undefined}
                    disabled={disabled}
                    draggable={!disabled}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("application/x-kora-node", kind);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    className={cn(
                      "hover:bg-muted/60 flex w-full cursor-grab items-center gap-2 rounded-lg border px-2 py-2 text-left transition-colors active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-60",
                      isActive && "border-brand bg-muted/60",
                    )}
                    onClick={() => onAdd(kind)}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-md text-xs" style={{ color: meta.color, background: `${meta.color}18` }}>
                      {meta.glyph}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="block text-xs font-semibold">{meta.label}</span>
                        {!LIVE_KINDS.has(kind) ? (
                          <Badge variant="outline" className="text-2xs px-1 py-0" title="You can place this step, but it doesn’t run yet.">
                            Not live yet
                          </Badge>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground block truncate text-2xs">{meta.description}</span>
                    </span>
                    <Plus size={14} className="text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          );
        })}
        <div className="text-muted-foreground flex items-start gap-1.5 border-t pt-3 text-2xs">
          <ShieldCheck size={13} className="mt-0.5 shrink-0" />
          Provider credentials and unrestricted tools are never shown here.
        </div>
      </CardContent>
    </Card>
  );
});
