"use client";

import { UserRoundCog } from "lucide-react";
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
import { navByPersona, personaLanding, personas, type Persona } from "@/lib/persona";
import { usePersonaStore } from "@/stores/persona";

interface PaletteCommand {
  id: string;
  label: string;
  hint: string;
  href: string;
  group: string;
  persona?: Persona;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { persona, setPersona } = usePersonaStore();
  const [query, setQuery] = useState("");

  const commands = useMemo<PaletteCommand[]>(() => {
    const navigation: PaletteCommand[] = navByPersona[persona].flatMap((group) =>
      group.items.map((item) => ({
        id: item.href,
        label: item.label,
        hint: item.href,
        href: item.href,
        group: group.title,
      })),
    );
    const switches: PaletteCommand[] = personas
      .filter((meta) => meta.id !== persona)
      .map((meta) => ({
        id: `switch-${meta.id}`,
        label: `Switch to ${meta.label}`,
        hint: meta.description,
        href: "",
        group: "PERSONA",
        persona: meta.id,
      }));
    return [...navigation, ...switches];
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
    if (command.persona) {
      setPersona(command.persona);
      router.push(personaLanding[command.persona]);
    } else {
      router.push(command.href);
    }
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
            placeholder="Search pages and personas…"
            value={query}
            onValueChange={setQuery}
            autoFocus
          />
          <CommandList>
            <CommandEmpty>No matching destinations for this persona.</CommandEmpty>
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
                      {command.persona ? (
                        <UserRoundCog className="text-muted-foreground" />
                      ) : null}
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
              Only destinations allowed for the active persona are listed.
            </span>
          </div>
        </Command>
      </div>
    </div>
  );
}
