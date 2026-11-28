import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Metrics are neutral (PRIN-50): colour is reserved for meaning (verified, AI, degraded, critical, info),
// so a tile never takes a tone just to look different from its neighbours.

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  trend?: string;
}) {
  return (
    <Card className="gap-0 py-4 shadow-sm">
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground",
            )}
          >
            <Icon size={16} />
          </span>
        </div>
        <div className="text-metric font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </div>
        <div className="text-sm text-muted-foreground">
          {trend ? (
            <span className="mr-1.5 font-medium">{trend}</span>
          ) : null}
          {detail}
        </div>
      </CardContent>
    </Card>
  );
}
