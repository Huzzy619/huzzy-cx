"use client";

import {
  ArrowUpRight,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  Command as CommandIcon,
  LogOut,
  Menu,
  MoreHorizontal,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AgentControls } from "@/components/agent-controls";
import { Brand } from "@/components/brand";
import { CommandPalette } from "@/components/command-palette";
import { ConnectionStrip } from "@/components/connection-strip";
import { InterventionStrip } from "@/components/intervention-strip";
import { NotificationsPopover } from "@/components/notifications-popover";
import { GO_TARGETS, ShortcutMap } from "@/components/shortcut-map";
import { ThemeToggle } from "@/components/theme/toggle";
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
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  breadcrumbSegments,
  navByPersona,
  navFooterByPersona,
  personaAllows,
  personaLanding,
  type Persona,
} from "@/lib/persona";
import { connectRealtime, disconnectRealtime } from "@/lib/realtime";
import { initialsFor, roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { useRecordTitles } from "@/stores/record-titles";
import { useSessionStore } from "@/stores/session";

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const principal = useSessionStore((state) => state.principal);
  const organisations = useSessionStore((state) => state.organisations);
  const logout = useSessionStore((state) => state.logout);
  const persona: Persona = principal?.persona ?? "unrecognised";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const collapseKey = `kora.sidebar.collapsed.${principal?.userId ?? "anon"}`;

  // Sidebar rail state persists per user (IA-24).
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(collapseKey) === "1");
    } catch {
      setCollapsed(false);
    }
  }, [collapseKey]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(collapseKey, next ? "1" : "0");
      } catch {
        /* storage unavailable: the choice lasts for this visit */
      }
      return next;
    });
  }, [collapseKey]);

  const navGroups = navByPersona[persona];
  const navFooter = navFooterByPersona[persona];
  const allowed = personaAllows(persona, pathname);
  const recordTitles = useRecordTitles((state) => state.titles);
  const segments = breadcrumbSegments(pathname, recordTitles);
  const organisationName = principal?.organisationName ?? "Workspace";
  const displayName = principal?.fullName ?? "Member";

  // One live socket per tab while signed in (RT-01).
  useEffect(() => {
    if (!principal?.organisationId) return;
    connectRealtime();
    return () => disconnectRealtime();
  }, [principal?.organisationId]);

  const goTargets = GO_TARGETS.filter((target) => personaAllows(persona, target.href));

  // Global keys (INT-01…05). Single keys are ignored while typing so they never hijack a field.
  useEffect(() => {
    let goPending = false;
    let goTimer: number | undefined;
    function typing(target: EventTarget | null) {
      const el = target as HTMLElement | null;
      if (!el) return false;
      return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
    }
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const key = event.key;
      if (goPending) {
        goPending = false;
        window.clearTimeout(goTimer);
        const target = goTargets.find((candidate) => candidate.key === key.toLowerCase());
        if (target) {
          event.preventDefault();
          router.push(target.href);
        }
        return;
      }
      if (key === "?") {
        event.preventDefault();
        setHelpOpen(true);
      } else if (key === "[") {
        event.preventDefault();
        toggleCollapsed();
      } else if (key === "/") {
        const search = document.querySelector<HTMLInputElement>('main input[aria-label^="Search"], input[aria-label^="Search"]');
        if (search) {
          event.preventDefault();
          search.focus();
        }
      } else if (key.toLowerCase() === "g" && !event.shiftKey) {
        goPending = true;
        goTimer = window.setTimeout(() => {
          goPending = false;
        }, 1200);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(goTimer);
    };
  }, [goTargets, router, toggleCollapsed]);

  async function signOut() {
    await logout();
    router.push("/login");
  }

  const sidebarProps = {
    organisationName,
    displayName,
    role: principal?.role ?? "agent",
    navGroups,
    navFooter,
    pathname,
    profileOpen,
    setProfileOpen,
    canSwitchOrganisation: organisations.length > 1,
    onNavigate: () => setSidebarOpen(false),
    onSignOut: () => void signOut(),
  };

  return (
    <div className="bg-background text-foreground flex h-svh overflow-hidden text-sm">
      <aside
        className={cn(
          "bg-surface hidden h-svh shrink-0 flex-col overflow-hidden border-r border-border transition-[width] duration-200 md:flex",
          collapsed ? "w-14" : "w-60",
        )}
      >
        <SidebarBody {...sidebarProps} collapsed={collapsed} />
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
            className="text-muted-foreground flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-sm"
          >
            <span className="hidden truncate sm:inline">{organisationName}</span>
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
            <Button
              variant="outline"
              size="sm"
              className="text-muted-foreground h-8 gap-2 px-2.5 font-medium"
              onClick={() => setPaletteOpen(true)}
            >
              <Search size={14} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Search</span>
              <kbd aria-hidden="true" className="bg-muted text-muted-foreground pointer-events-none hidden items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-2xs sm:inline-flex">
                <CommandIcon size={10} /> K
              </kbd>
            </Button>

            {persona === "agent" || persona === "supervisor" ? <AgentControls placement="header" /> : null}

            <NotificationsPopover />

            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden sm:inline-flex"
              aria-label="Keyboard shortcuts and help"
              title="Shortcuts and help (?)"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp size={17} />
            </Button>

            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden md:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={`${collapsed ? "Expand" : "Collapse"} sidebar ([)`}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </Button>
          </div>
        </header>

        <InterventionStrip />
        <ConnectionStrip />

        <div className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          {allowed ? children : <PersonaGate persona={persona} />}
        </div>
      </div>

      <ShortcutMap open={helpOpen} onOpenChange={setHelpOpen} goTargets={goTargets} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        persona={persona}
      />
    </div>
  );
}

function SidebarBody({
  organisationName,
  displayName,
  role,
  navGroups,
  navFooter,
  pathname,
  canSwitchOrganisation,
  profileOpen,
  setProfileOpen,
  onNavigate,
  onSignOut,
  collapsed = false,
}: {
  organisationName: string;
  displayName: string;
  role: string;
  navGroups: (typeof navByPersona)[Persona];
  navFooter: (typeof navFooterByPersona)[Persona];
  pathname: string;
  canSwitchOrganisation: boolean;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  onNavigate: () => void;
  onSignOut: () => void;
  /** Icon rail (IA-24): labels move into aria-label + tooltip. */
  collapsed?: boolean;
}) {
  const initials = initialsFor(displayName);
  const hideText = collapsed ? "hidden" : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className={cn("flex shrink-0 items-center justify-between overflow-hidden pt-4 pb-3", collapsed ? "px-3" : "px-3")}>
        <Brand />
      </div>

      {canSwitchOrganisation ? (
      <Link
        href="/select-organisation"
        onClick={onNavigate}
        className="hover:bg-accent mx-2 mb-2 flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors"
      >
        <span className="bg-brand text-on-brand grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
          {initialsFor(organisationName).slice(0, 1)}
        </span>
        <span className={cn("min-w-0 flex-1", hideText)}>
          <span className="block truncate text-sm font-semibold leading-tight">
            {organisationName}
          </span>
          <span className="text-muted-foreground block truncate text-2xs">
            {roleLabel(role)}
          </span>
        </span>
      </Link>
      ) : (
      <div className="mx-2 mb-2 flex shrink-0 items-center gap-2.5 rounded-lg px-2 py-2 text-left">
        <span className="bg-brand text-on-brand grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
          {initialsFor(organisationName).slice(0, 1)}
        </span>
        <span className={cn("min-w-0 flex-1", hideText)}>
          <span className="block truncate text-sm font-semibold leading-tight">
            {organisationName}
          </span>
          <span className="text-muted-foreground block truncate text-2xs">
            {roleLabel(role)}
          </span>
        </span>
      </div>
      )}

      {/* min-h-0 is required so flex-1 can shrink and ScrollArea actually scrolls */}
      <div className="min-h-0 flex-1 overflow-hidden">
      <ScrollArea className="h-full px-2">
        <nav className="space-y-4 pb-3" aria-label="Console">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-0.5" data-cy="nav-group" data-title={group.title}>
              <p className={cn("text-muted-foreground px-2 pb-1 text-2xs font-semibold tracking-wide uppercase", collapsed && "sr-only")}>
                {group.title}
              </p>
              {group.items.map(({ label, href, icon: Icon, count }) => {
                const active = isActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? label : undefined}
                    title={collapsed ? label : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "text-muted-foreground hover:bg-accent hover:text-foreground flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors",
                      collapsed && "justify-center",
                      active && "bg-brand/10 text-brand-text hover:bg-brand/10 hover:text-brand-text",
                    )}
                  >
                    <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                    <span className={cn("min-w-0 flex-1 truncate", hideText)}>{label}</span>
                    {count && !collapsed ? (
                      <span className="text-muted-foreground text-2xs tabular-nums">{count}</span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>
      </div>

      {navFooter.length ? (
        <div data-cy="nav-footer" className="shrink-0 space-y-0.5 border-t border-border px-2 pt-2">
          {navFooter.map(({ label, href, icon: Icon }) => {
            const active = isActive(pathname, href) || (href === "/app/settings" && pathname.startsWith("/app/settings"));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? label : undefined}
                title={collapsed ? label : undefined}
                onClick={onNavigate}
                className={cn(
                  "text-muted-foreground hover:bg-accent hover:text-foreground flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors",
                  collapsed && "justify-center",
                  active && "bg-brand/10 text-brand-text hover:bg-brand/10 hover:text-brand-text",
                )}
              >
                <Icon size={16} strokeWidth={1.8} className="shrink-0" />
                <span className={cn("min-w-0 flex-1 truncate", hideText)}>{label}</span>
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="mt-auto shrink-0 space-y-2 border-t border-border p-2">
        <DropdownMenu open={profileOpen} onOpenChange={setProfileOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              data-cy="profile-menu"
              variant="ghost"
              className="h-auto w-full justify-start gap-2.5 px-2 py-2 font-normal"
              aria-expanded={profileOpen}
            >
              <span className="bg-brand/15 text-brand-text grid size-8 shrink-0 place-items-center rounded-lg text-2xs font-bold">
                {initials}
              </span>
              <span className={cn("min-w-0 flex-1 text-left", hideText)}>
                <span className="text-foreground block truncate text-sm font-semibold leading-tight">
                  {displayName}
                </span>
                <span className="text-muted-foreground block truncate text-2xs">
                  {roleLabel(role)}
                </span>
              </span>
              <MoreHorizontal size={16} className={cn("text-muted-foreground shrink-0", hideText)} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-72">
            <DropdownMenuLabel className="text-muted-foreground font-normal">
              {displayName}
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
            <DropdownMenuItem asChild>
              <Link href="/" onClick={onNavigate}>
                Return to Kora website
                <ArrowUpRight size={14} className="ml-auto" />
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              data-cy="sign-out"
              onSelect={() => {
                setProfileOpen(false);
                onSignOut();
              }}
            >
              <LogOut size={14} />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function PersonaGate({ persona }: { persona: Persona }) {
  const unrecognised = persona === "unrecognised";
  return (
    <div data-cy="persona-gate" className="mx-auto flex max-w-lg flex-col items-center justify-center py-12">
      <Card className="w-full gap-4 py-6 shadow-sm">
        <CardHeader className="items-center text-center">
          <span className="bg-brand/10 text-brand-text mb-1 grid size-11 place-items-center rounded-xl">
            <ShieldCheck size={20} />
          </span>
          <p className="text-brand-text text-2xs font-semibold tracking-wide uppercase">
            Access controlled
          </p>
          <CardTitle className="text-lg">
            {unrecognised ? "Your role isn’t recognised." : "This area is not available to your role."}
          </CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            {unrecognised
              ? "Ask your workspace owner to give you a supported role. Until then you can only open your profile."
              : "Your membership does not include this part of the workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="brand" size="sm" className="w-full">
            <Link href={personaLanding[persona]}>{unrecognised ? "Open my profile" : "Back to your workspace"}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/** Active when the path matches the link's path (query strings such as ?view=mine are ignored). */
function isActive(pathname: string, href: string) {
  const path = href.split("?")[0];
  // The Floor owns queues and people, not approvals or quality reviews (which have their own entries).
  if (path === "/app/supervisor") {
    return pathname === path || /^\/app\/supervisor\/(queues|agents)(\/|$)/.test(pathname);
  }
  return pathname === path || (path !== "/app" && pathname.startsWith(`${path}/`));
}
