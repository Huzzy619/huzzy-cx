"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { countries, flagOf, type Country } from "@/lib/countries";
import { cn } from "@/lib/utils";

export function CountrySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (code: string) => void;
}) {
  const selected = countries.find((item) => item.code === value) ?? countries[0];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return countries;
    return countries.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.dial.replace("+", "").startsWith(q),
    );
  }, [query]);

  function choose(country: Country) {
    onChange(country.code);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 gap-1.5 rounded-lg px-2.5 font-medium"
          aria-haspopup="listbox"
        >
          <span>{flagOf(selected.code)}</span>
          <span className="text-sm">{selected.dial}</span>
          <ChevronDown size={13} className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <div className="border-b border-border p-2">
          <label className="bg-secondary/50 flex items-center gap-2 rounded-lg px-2.5 py-2">
            <Search size={14} className="text-muted-foreground" />
            <input
              className="placeholder:text-muted-foreground w-full bg-transparent text-sm outline-none"
              placeholder="Search name or +code"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="max-h-56 overflow-y-auto p-1" role="listbox">
          {filtered.map((item) => (
            <button
              type="button"
              role="option"
              aria-selected={item.code === value}
              key={item.code + item.dial}
              className={cn(
                "hover:bg-accent flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm",
                item.code === value && "bg-accent",
              )}
              onClick={() => choose(item)}
            >
              <span>{flagOf(item.code)}</span>
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="text-muted-foreground text-xs">{item.dial}</span>
              {item.code === value && <Check size={14} className="text-brand-text" />}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="text-muted-foreground px-3 py-4 text-center text-xs">
              No countries match “{query}”.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
