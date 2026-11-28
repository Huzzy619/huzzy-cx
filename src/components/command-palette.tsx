"use client";

import { tenantPage } from "@/lib/api";
import { settingsLinksFor } from "@/lib/settings-sections";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { navByPersona, personaAllows, type Persona } from "@/lib/persona";

interface PaletteCommand {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: string;
}

type NamedRecord = { id: string; name: string };

/** Things to do, not just places to go (INT-06). Shown only when the persona may open the target. */
const ACTIONS = [
  { label: "New voice agent", hint: "Build", href: "/app/designer/voice-agents" },
  { label: "New workflow", hint: "Build", href: "/app/designer/workflows" },
  { label: "New campaign", hint: "Build", href: "/app/designer/campaigns/new" },
  { label: "Invite teammate", hint: "Settings · Team", href: "/app/settings/team" },
  { label: "Create API key", hint: "Developer", href: "/app/developer/api-keys" },
];

export function CommandPalette({
  open,
  onClose,
  persona,
}: {
  open: boolean;
  onClose: () => void;
  persona: Persona;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<{ agents: NamedRecord[]; workflows: NamedRecord[] }>({ agents: [], workflows: [] });
  const [customers, setCustomers] = useState<PaletteCommand[]>([]);

  // Records the persona may open: agents and workflows load once per opening; customers search the server.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Promise.all([
      personaAllows(persona, "/app/designer/voice-agents") ? tenantPage<NamedRecord>("/voice-agents").catch(() => []) : [],
      personaAllows(persona, "/app/designer/workflows") ? tenantPage<NamedRecord>("/workflows/definitions").catch(() => []) : [],
    ]).then(([agents, workflows]) => {
      if (!cancelled) setCatalog({ agents, workflows });
    });
    return () => {
      cancelled = true;
    };
  }, [open, persona]);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2 || !personaAllows(persona, "/app/customers")) {
      setCustomers([]);
      return;
    }
    const timer = window.setTimeout(() => {
      tenantPage<{ id: string; display_name: string }>(`/customers?q=${encodeURIComponent(q)}&page_size=5`)
        .then((rows) =>
          setCustomers(
            rows.map((row) => ({ id: `customer:${row.id}`, label: row.display_name, hint: "Customer", href: `/app/customers/${row.id}`, group: "Records" })),
          ),
        )
        .catch(() => setCustomers([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open, persona, query]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const title = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
    const navigation: PaletteCommand[] = navByPersona[persona].flatMap((group) =>
      group.items.map((item) => ({ id: item.href, label: item.label, hint: title(group.title), href: item.href, group: group.title })),
    );
    // Settings and Developer pages are no longer listed in the sidebar (IA-22); the palette still reaches them.
    const seen = new Set(navigation.map((command) => command.href));
    const settings: PaletteCommand[] = [
      ...(personaAllows(persona, "/app/settings") ? [{ label: "Settings", href: "/app/settings", group: "Settings" as const }] : []),
      ...settingsLinksFor(persona),
    ]
      .filter((link) => !seen.has(link.href))
      .map((link) => ({ id: link.href, label: link.label, hint: link.group, href: link.href, group: link.group }));
    const actions: PaletteCommand[] = ACTIONS.filter((action) => personaAllows(persona, action.href)).map((action) => ({
      id: `action:${action.label}`,
      label: action.label,
      hint: action.hint,
      href: action.href,
      group: "Actions",
    }));
    return [...navigation, ...settings, ...actions];
  }, [persona]);

  const records = useMemo<PaletteCommand[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const match = (rows: NamedRecord[], hint: string, base: string) =>
      rows
        .filter((row) => row.name?.toLowerCase().includes(q))
        .slice(0, 5)
        .map((row) => ({ id: `${hint}:${row.id}`, label: row.name, hint, href: `${base}/${row.id}`, group: "Records" }));
    return [
      ...customers,
      ...match(catalog.agents, "Voice agent", "/app/designer/voice-agents"),
      ...match(catalog.workflows, "Workflow", "/app/designer/workflows"),
    ];
  }, [catalog, customers, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint}`.toLowerCase().includes(q),
    );
  }, [commands, query]);

  const visible = useMemo(() => [...filtered, ...records], [filtered, records]);

  const groups = useMemo(() => {
    const map = new Map<string, PaletteCommand[]>();
    for (const command of visible) {
      const list = map.get(command.group) ?? [];
      list.push(command);
      map.set(command.group, list);
    }
    return [...map.entries()];
  }, [visible]);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function run(command: PaletteCommand) {
    router.push(command.href);
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh]"
      role="presentation"
      data-testid="command-palette-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette"
        className="bg-background w-full max-w-lg overflow-hidden rounded-xl border shadow-lg"
      >
        <Command shouldFilter={false} className="rounded-lg border-0 shadow-none">
          <CommandInput
            placeholder="Search pages and settings, actions, customers, agents…"
            value={query}
            onValueChange={setQuery}
            autoFocus
          />
          <CommandList>
            <CommandEmpty>No matching destinations for this role.</CommandEmpty>
            {groups.map(([group, items], index) => (
              <div key={group}>
                {index > 0 ? <CommandSeparator /> : null}
                <CommandGroup heading={group}>
                  {items.map((command) => (
                    <CommandItem
                      key={command.id}
                      value={`${command.label} ${command.hint} ${command.id}`}
                      onSelect={() => run(command)}
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-medium">{command.label}</span>
                        <span className="text-muted-foreground truncate text-xs">
                          {command.hint}
                        </span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </div>
            ))}
          </CommandList>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-2 text-2xs">
            <span className="inline-flex items-center gap-1">
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-2xs">↑</kbd>
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-2xs">↓</kbd>
              navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-2xs">↵</kbd>
              open
            </span>
            <span className="sm:ml-auto">
              Only destinations allowed for your role are listed.
            </span>
          </div>
        </Command>
      </div>
    </div>
  );
}
