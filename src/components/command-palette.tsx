"use client";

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
import { navByPersona, type Persona } from "@/lib/persona";

interface PaletteCommand {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: string;
}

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

  const commands = useMemo<PaletteCommand[]>(() => {
    const title = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
    const navigation: PaletteCommand[] = navByPersona[persona].flatMap((group) =>
      group.items.map((item) => ({ id: item.href, label: item.label, hint: title(group.title), href: item.href, group: group.title })),
    );
    return navigation;
  }, [persona]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint}`.toLowerCase().includes(q),
    );
  }, [commands, query]);

  const groups = useMemo(() => {
    const map = new Map<string, PaletteCommand[]>();
    for (const command of filtered) {
      const list = map.get(command.group) ?? [];
      list.push(command);
      map.set(command.group, list);
    }
    return [...map.entries()];
  }, [filtered]);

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
            placeholder="Search pages and settings…"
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
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1">
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-[10px]">↑</kbd>
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-[10px]">↓</kbd>
              navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="bg-muted rounded px-1 py-0.5 font-mono text-[10px]">↵</kbd>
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
