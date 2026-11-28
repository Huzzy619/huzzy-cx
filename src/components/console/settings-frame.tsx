"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { settingsLinksFor } from "@/lib/settings-sections";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/session";

/**
 * Settings and Developer pages share one sub-nav column (SPACE-50): the global sidebar has a single
 * Settings entry, so this is the only list of sections. Hidden when the persona can open just one page.
 */
export function SettingsFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const persona = useSessionStore((state) => state.principal?.persona ?? "unrecognised");
  const links = settingsLinksFor(persona);
  if (links.length <= 1 || pathname === "/app/settings") return <div className="space-y-6">{children}</div>;

  const groups = (["Settings", "Developer"] as const)
    .map((group) => ({ group, items: links.filter((link) => link.group === group) }))
    .filter((entry) => entry.items.length);

  return (
    <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="space-y-4 lg:sticky lg:top-0 lg:self-start">
        {groups.map(({ group, items }) => (
          <div key={group} className="space-y-0.5">
            <p className="text-muted-foreground px-2 pb-1 text-2xs font-semibold tracking-wide uppercase">{group}</p>
            {items.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-muted-foreground hover:bg-accent hover:text-foreground flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium",
                    active && "bg-brand/10 text-brand-text hover:bg-brand/10 hover:text-brand-text",
                  )}
                >
                  <Icon size={15} strokeWidth={1.8} />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
