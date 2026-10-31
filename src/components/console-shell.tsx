"use client";

import {
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Command as CommandIcon,
  LogOut,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  Search,
  ShieldCheck,
  UserRound,
  UserRoundCog,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { CommandPalette } from "@/components/command-palette";
import { IncomingOffer } from "@/components/incoming-offer";
import { InterventionBanner } from "@/components/intervention-banner";
import { NotificationsPopover } from "@/components/notifications-popover";
import { SoftphoneDock } from "@/components/softphone-dock";
import { ThemeToggle } from "@/components/theme/toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { WrapUpDrawer } from "@/components/wrap-up-drawer";
import {
  breadcrumbSegments,
  navByPersona,
  personaLanding,
  personaAllows,
  personas,
  restrictedTo,
  type Persona,
} from "@/lib/persona";
import { cn } from "@/lib/utils";
import { usePersonaStore } from "@/stores/persona";

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { persona, setPersona } = usePersonaStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const navGroups = navByPersona[persona];
  const currentMeta = personas.find((meta) => meta.id === persona) ?? personas[0];
  const allowed = personaAllows(persona, pathname);
  const segments = breadcrumbSegments(pathname);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function switchPersona(id: Persona) {
    setPersona(id);
    setProfileOpen(false);
    setSidebarOpen(false);
    router.push(personaLanding[id]);
  }

  const sidebarProps = {
    currentMeta,
    navGroups,
    pathname,
    persona,
    profileOpen,
    setProfileOpen,
    onNavigate: () => setSidebarOpen(false),
    onSwitchPersona: switchPersona,
  };

  return (
    <div className="bg-background text-foreground flex h-svh overflow-hidden text-[13.5px]">
      <aside className="bg-surface hidden h-svh w-60 shrink-0 flex-col overflow-hidden border-r border-border md:flex">
        <SidebarBody {...sidebarProps} />
      </aside>

      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="bg-surface w-60 gap-0 overflow-hidden p-0 sm:max-w-60" showCloseButton={false}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarBody {...sidebarProps} />
        </SheetContent>
      </Sheet>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="bg-surface/95 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border px-3 backdrop-blur-md md:px-5">
          <Button
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={18} />
          </Button>

          <nav
            aria-label="Breadcrumb"
            className="text-muted-foreground flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-[13px] capitalize"
          >
            <span className="hidden truncate sm:inline">Northstar Financial</span>
            {segments.map((segment, index) => (
              <span className="flex items-center gap-1.5 truncate" key={`${segment}-${index}`}>
                <span className="text-border hidden sm:inline">/</span>
                {index === segments.length - 1 ? (
                  <span className="text-foreground truncate font-semibold">{segment}</span>
                ) : (
                  <span className="hidden truncate sm:inline">{segment}</span>
                )}
              </span>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <Badge
              variant="outline"
              className="border-brand/30 text-brand hidden gap-1.5 rounded-md px-2 py-0.5 font-semibold tracking-wide lg:inline-flex"
            >
              <span className="bg-brand size-1.5 rounded-full" />
              DEMO WORKSPACE
            </Badge>

            <Button
              variant="outline"
              size="sm"
              className="text-muted-foreground h-8 gap-2 px-2.5 font-medium"
              aria-label="Search"
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={14} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="bg-muted text-muted-foreground pointer-events-none hidden items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] sm:inline-flex">
                <CommandIcon size={10} /> K
              </kbd>
            </Button>

            <NotificationsPopover />

            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden sm:inline-flex"
              aria-label="Help"
            >
              <CircleHelp size={17} />
            </Button>

            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose size={17} />
            </Button>
          </div>
        </header>

        <div className="bg-brand/5 text-muted-foreground flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5 text-[12px] md:px-5">
          <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[10px] font-semibold tracking-wide">
            PREVIEW
          </Badge>
          <span className="truncate">
            This workspace uses illustrative data. API integrations are not connected yet.
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          {allowed ? children : <PersonaGate pathname={pathname} onSwitch={switchPersona} />}
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <InterventionBanner />
      <SoftphoneDock />
      <WrapUpDrawer />
      <IncomingOffer />
    </div>
  );
}

function SidebarBody({
  currentMeta,
  navGroups,
  pathname,
  persona,
  profileOpen,
  setProfileOpen,
  onNavigate,
  onSwitchPersona,
}: {
  currentMeta: (typeof personas)[number];
  navGroups: (typeof navByPersona)[Persona];
  pathname: string;
  persona: Persona;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  onNavigate: () => void;
  onSwitchPersona: (id: Persona) => void;
}) {
  const initials = currentMeta.role
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between px-3 pt-4 pb-3">
        <Brand />
      </div>

      <button
        type="button"
        className="hover:bg-accent mx-2 mb-2 flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors"
      >
        <span className="bg-brand text-primary grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
          N
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold leading-tight">
            Northstar Financial
          </span>
          <span className="text-muted-foreground block truncate text-[11px]">
            Enterprise workspace
          </span>
        </span>
        <ChevronDown size={14} className="text-muted-foreground shrink-0" />
      </button>

      <div className="bg-brand/5 mx-2 mb-2 flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5">
        <span className="bg-brand/15 text-brand grid size-7 shrink-0 place-items-center rounded-md">
          <UserRoundCog size={14} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
            Active persona
          </span>
          <span className="block truncate text-[12px] font-semibold leading-tight">
            {currentMeta.label}
          </span>
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Change persona"
          onClick={() => setProfileOpen(!profileOpen)}
        >
          <ChevronDown size={14} />
        </Button>
      </div>

      {/* min-h-0 is required so flex-1 can shrink and ScrollArea actually scrolls */}
      <div className="min-h-0 flex-1 overflow-hidden">
      <ScrollArea className="h-full px-2">
        <nav className="space-y-4 pb-3" aria-label="Console">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <p className="text-muted-foreground px-2 pb-1 text-[10px] font-semibold tracking-wide uppercase">
                {group.title}
              </p>
              {group.items.map(({ label, href, icon: Icon, count }) => {
                const active =
                  pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onNavigate}
                    className={cn(
                      "text-muted-foreground hover:bg-accent hover:text-foreground flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium transition-colors",
                      active && "bg-brand/10 text-brand hover:bg-brand/10 hover:text-brand",
                    )}
                  >
                    <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {count ? (
                      <span className="text-muted-foreground text-[11px] tabular-nums">{count}</span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>
      </div>

      <div className="mt-auto shrink-0 space-y-2 border-t border-border p-2">
        <div className="text-muted-foreground flex items-center gap-2 px-2 py-1 text-[11px]">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
          <span className="flex-1 truncate">All systems operational</span>
          <span
            className="bg-muted grid size-4 place-items-center rounded-full text-[9px] font-semibold"
            title="Status"
          >
            i
          </span>
        </div>

        <DropdownMenu open={profileOpen} onOpenChange={setProfileOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-auto w-full justify-start gap-2.5 px-2 py-2 font-normal"
              aria-expanded={profileOpen}
            >
              <span className="bg-brand/15 text-brand grid size-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold">
                {initials}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="text-foreground block truncate text-[13px] font-semibold leading-tight">
                  {currentMeta.role}
                </span>
                <span className="text-muted-foreground block truncate text-[11px]">
                  {currentMeta.label}
                </span>
              </span>
              <MoreHorizontal size={16} className="text-muted-foreground shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-72">
            <DropdownMenuLabel className="text-muted-foreground font-normal">
              Switch persona to preview a different workspace
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/app/profile" onClick={onNavigate}>
                <span className="bg-muted grid size-7 place-items-center rounded-md">
                  <UserRound size={14} />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">My profile</span>
                  <span className="text-muted-foreground text-xs">
                    Picture, phone, password &amp; preferences
                  </span>
                </span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {personas.map((meta) => (
              <DropdownMenuItem key={meta.id} onSelect={() => onSwitchPersona(meta.id)}>
                <span className="bg-muted grid size-7 place-items-center rounded-md">
                  <UserRoundCog size={14} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{meta.label}</span>
                  <span className="text-muted-foreground text-xs">{meta.description}</span>
                </span>
                {meta.id === persona ? <Check size={14} className="text-brand" /> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/" onClick={onNavigate}>
                Return to Kora website
                <ArrowUpRight size={14} className="ml-auto" />
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setProfileOpen(false)}>
              <LogOut size={14} />
              Sign out
              <span className="text-muted-foreground ml-auto text-xs">Prototype</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function PersonaGate({
  pathname,
  onSwitch,
}: {
  pathname: string;
  onSwitch: (id: Persona) => void;
}) {
  const allowedPersonas = restrictedTo(pathname);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-12">
      <Card className="w-full gap-4 py-6 shadow-sm">
        <CardHeader className="items-center text-center">
          <span className="bg-brand/10 text-brand mb-1 grid size-11 place-items-center rounded-xl">
            <ShieldCheck size={20} />
          </span>
          <p className="text-brand text-[11px] font-semibold tracking-wide uppercase">
            Access controlled
          </p>
          <CardTitle className="text-lg">This area is not available to your persona.</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            In production, server sessions and RBAC rules enforce this boundary. In this preview,
            switch persona to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
            {allowedPersonas.map((meta) => (
              <Button key={meta.id} variant="brand" size="sm" onClick={() => onSwitch(meta.id)}>
                <UserRoundCog size={14} />
                Continue as {meta.label}
              </Button>
            ))}
          </div>
          <Separator />
          <p className="text-muted-foreground flex items-start gap-2 text-center text-xs leading-relaxed sm:justify-center">
            <Bell size={13} className="mt-0.5 shrink-0" />
            Unprivileged roles cannot view approvals, interventions, or billing in production.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
