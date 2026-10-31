"use client";

import { ArrowRight, Building2, Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const organisations = [
  {
    id: "northstar",
    name: "Northstar Financial",
    type: "Enterprise workspace",
    initials: "N",
  },
  {
    id: "harbour",
    name: "Harbour Support Group",
    type: "Preview workspace",
    initials: "H",
  },
];

export default function SelectOrganisationPage() {
  const [selected, setSelected] = useState("northstar");

  return (
    <AuthShell backHref="/login" backLabel="Back to sign in">
      <Card className="gap-0 rounded-xl border-border/80 px-8 py-10 shadow-[0_20px_70px_rgba(28,42,44,.08)] sm:px-[42px]">
        <span className="bg-brand/10 text-brand mb-6 grid size-11 place-items-center rounded-xl">
          <Building2 size={20} />
        </span>
        <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em]">
          YOUR WORKSPACES
        </p>
        <h1 className="font-display mt-3 mb-2 text-[28px] font-semibold tracking-[-1.1px]">
          Where to?
        </h1>
        <p className="text-muted-foreground mb-6 text-xs leading-relaxed">
          Choose the workspace you want to explore in this preview.
        </p>

        <div className="mb-5 space-y-2">
          {organisations.map((org) => (
            <button
              key={org.id}
              type="button"
              onClick={() => setSelected(org.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
                selected === org.id
                  ? "border-brand/50 bg-brand/5"
                  : "border-border hover:bg-accent/50",
              )}
            >
              <span className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-lg text-sm font-bold">
                {org.initials}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{org.name}</b>
                <small className="text-muted-foreground text-xs">{org.type}</small>
              </span>
              {selected === org.id && (
                <span className="bg-brand text-primary grid size-6 place-items-center rounded-full">
                  <Check size={13} />
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="text-muted-foreground mb-5 flex items-start gap-2 rounded-lg border border-border/70 bg-secondary/40 px-3 py-2.5 text-xs">
          <ShieldCheck size={14} className="text-brand mt-0.5 shrink-0" />
          Workspace selection is illustrative; no identity or tenant access is verified.
        </div>

        <Button asChild className="h-11 w-full" size="lg">
          <Link href="/app">
            Continue to preview <ArrowRight size={16} />
          </Link>
        </Button>
      </Card>
    </AuthShell>
  );
}
