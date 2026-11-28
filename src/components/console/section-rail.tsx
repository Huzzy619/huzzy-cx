"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type SectionRailItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  tone?: "default" | "danger";
};

export function SectionRail({
  sections,
  className,
}: {
  sections: SectionRailItem[];
  className?: string;
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    if (!sections.length) return;

    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => Boolean(element));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.1, 0.25, 0.5],
      },
    );

    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [sections]);

  function scrollTo(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
  }

  return (
    <>
      <nav
        aria-label="Sections"
        className={cn(
          "sticky top-20 hidden w-52 shrink-0 self-start rounded-xl border bg-card p-2 shadow-sm lg:block",
          className,
        )}
      >
        <ul className="space-y-0.5">
          {sections.map(({ id, label, icon: Icon, tone }) => {
            const active = activeId === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => scrollTo(id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    tone === "danger" && !active && "text-destructive/80",
                    tone === "danger" && active && "bg-destructive/10 text-destructive",
                  )}
                >
                  {Icon ? <Icon size={15} className="shrink-0" /> : null}
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:hidden">
        {sections.map(({ id, label, tone }) => {
          const active = activeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => scrollTo(id)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap",
                active
                  ? "border-brand/40 bg-brand/10 text-brand-text"
                  : "bg-card text-muted-foreground hover:bg-muted/50",
                tone === "danger" && active && "border-destructive/40 bg-destructive/10 text-destructive",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function SectionRailLayout({
  sections,
  children,
  className,
}: {
  sections: SectionRailItem[];
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 lg:flex-row lg:gap-8", className)}>
      <SectionRail sections={sections} />
      <div className="min-w-0 flex-1 space-y-4">{children}</div>
    </div>
  );
}
