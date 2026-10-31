import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const toneStyles = {
  orange: "bg-brand/10 text-brand",
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  blue: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
} as const;

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
  tone = "orange",
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  trend?: string;
  tone?: keyof typeof toneStyles;
}) {
  return (
    <Card className="gap-0 py-4 shadow-sm">
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg",
              toneStyles[tone],
            )}
          >
            <Icon size={16} />
          </span>
        </div>
        <div className="text-2xl font-semibold tracking-tight text-foreground">
          {value}
        </div>
        <div className="text-sm text-muted-foreground">
          {trend ? (
            <span className="mr-1.5 font-medium text-brand">{trend}</span>
          ) : null}
          {detail}
        </div>
      </CardContent>
    </Card>
  );
}
