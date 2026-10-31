"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme/toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { label: "Platform", href: "/product" },
  { label: "Solutions", href: "/solutions" },
  { label: "Pricing", href: "/pricing" },
  { label: "Resources", href: "/resources" },
  { label: "Company", href: "/company/about" },
];

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onDark = overlay && !scrolled;

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  return (
    <header
      className={cn(
        "z-40 h-[68px] backdrop-blur-md transition-[background-color,border-color,color] duration-300",
        overlay ? "fixed inset-x-0 top-0" : "sticky top-0",
        onDark
          ? "border-b border-white/10 bg-[#0f181d]/55 text-white"
          : "bg-background/90 border-b border-border/70 text-foreground",
      )}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-[5%] lg:px-[7%]">
        <div className="flex items-center gap-10">
          <Brand light={onDark} />
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "text-[13.5px] font-semibold transition-colors",
                  onDark
                    ? "text-white/65 hover:text-white"
                    : "text-nav-muted hover:text-brand",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          {!onDark ? <ThemeToggle /> : null}
          <Link
            href="/login"
            className={cn(
              "hidden text-[13.5px] font-semibold transition-colors sm:inline",
              onDark ? "text-white/65 hover:text-white" : "text-nav-muted hover:text-brand",
            )}
          >
            Log in
          </Link>
          <Button
            asChild
            size="sm"
            className={cn(
              "hidden sm:inline-flex",
              onDark && "bg-white text-[#0f181d] hover:bg-white/90",
            )}
          >
            <Link href="/contact">
              Book a demo <ArrowUpRight size={15} />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn("lg:hidden", onDark && "text-white hover:bg-white/10 hover:text-white")}
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(true)}
          >
            <Menu size={20} />
          </Button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[min(100%,320px)]">
          <SheetHeader>
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex items-center justify-between">
              <Brand />
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </Button>
            </div>
          </SheetHeader>
          <nav className="mt-8 flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="hover:bg-accent rounded-lg px-3 py-3 text-sm font-semibold transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="hover:bg-accent rounded-lg px-3 py-3 text-sm font-semibold"
            >
              Log in
            </Link>
            <Button asChild className="mt-4" onClick={() => setOpen(false)}>
              <Link href="/contact">Book a demo</Link>
            </Button>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
