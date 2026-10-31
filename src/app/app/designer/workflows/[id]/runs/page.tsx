import { ArrowLeft, Check, ChevronRight, CircleAlert } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const runs = [
  ["10:36 AM", "Completed", "Payment date options shared", "KX-2841 · Mia Chen", "34 sec"],
  ["10:22 AM", "Handed off", "Specialist support requested", "KX-2840 · Jordan Lee", "02:18"],
  ["09:54 AM", "Completed", "Payment date question answered", "KX-2831 · Sam Rivera", "51 sec"],
] as const;

const resultTone: Record<string, string> = {
  Completed: "border-emerald-300 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  "Handed off": "border-sky-300 bg-sky-500/10 text-sky-800 dark:text-sky-300",
};

export default async function WorkflowRunsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main className="space-y-6">
      <Button variant="ghost" size="sm" className="text-muted-foreground -ml-2 w-fit" asChild>
        <Link href={`/app/designer/workflows/${id}`}>
          <ArrowLeft size={14} /> Payment date support
        </Link>
      </Button>
      <PageHeader
        title="Execution history"
        description="A readable timeline of recent illustrative workflow runs."
      />
      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="divide-y p-0">
          {runs.map((row) => (
            <div key={row[0]} className="flex items-center gap-3 px-4 py-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                <Check size={13} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row[2]}</p>
                <p className="text-muted-foreground text-xs">{row[3]}</p>
              </div>
              <Badge variant="outline" className={cn(resultTone[row[1]])}>
                {row[1]}
              </Badge>
              <span className="text-muted-foreground hidden text-xs sm:inline">{row[0]}</span>
              <span className="text-muted-foreground hidden text-xs tabular-nums md:inline">
                {row[4]}
              </span>
              <ChevronRight size={15} className="text-muted-foreground shrink-0" />
            </div>
          ))}
        </CardContent>
        <CardFooter className="text-muted-foreground gap-2 border-t py-3 text-xs">
          <CircleAlert size={13} className="shrink-0" />
          Example run history only. No workflow was executed.
        </CardFooter>
      </Card>
    </main>
  );
}
