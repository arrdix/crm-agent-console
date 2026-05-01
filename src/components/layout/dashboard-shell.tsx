"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Cpu, LogOut, PanelLeftClose, PanelLeftOpen, RefreshCw, Search } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { PulseDot } from "@/components/ui/pulse-dot";
import { actionLog, cn } from "@/lib/utils";
import { dashboardNavItems } from "./nav-items";

type DashboardShellProps = {
  action: (formData: FormData) => void;
  reregisterTelegramWebhookAction: () => Promise<WebhookActionState>;
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
  };
  organization: {
    name: string;
  };
};

type WebhookActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

type PendingNavigation = {
  href: string;
  fromPathname: string;
};

const initialWebhookActionState: WebhookActionState = {
  status: "idle",
  message: "",
};

function initialsForUser(name: string | null | undefined, email: string | null | undefined) {
  const source = name?.trim() || email?.trim() || "User";
  const words = source.split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function NavPendingIndicator() {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 shrink-0 rounded-full bg-current opacity-0 transition-opacity duration-150",
        pending && "animate-pulse opacity-70",
      )}
    />
  );
}

function TelegramWebhookPopover({
  action,
  isOpen,
  onClose,
}: {
  action: () => Promise<WebhookActionState>;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, initialWebhookActionState);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="absolute right-0 top-[calc(100%+8px)] z-20 w-64 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[0_12px_32px_rgba(15,23,42,0.14)]"
      role="menu"
    >
      <form action={formAction}>
        <Button
          type="submit"
          variant="ghost"
          loading={pending}
          icon={<RefreshCw className="size-3.5" />}
          onClick={actionLog}
          className="w-full justify-start rounded-md px-2.5 py-2 text-[var(--text)] hover:bg-[var(--surface-raised)]"
        >
          Reregister Telegram webhook
        </Button>
      </form>
      {state.message ? (
        <p
          className={cn(
            "mt-1 px-2.5 text-[11px]",
            state.status === "error" ? "text-[var(--error)]" : "text-[var(--accent)]",
          )}
        >
          {state.message}
        </p>
      ) : null}
      <button className="sr-only" type="button" onClick={onClose}>
        Close webhook menu
      </button>
    </div>
  );
}

export function DashboardShell({ action, children, organization, reregisterTelegramWebhookAction, user }: DashboardShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(true);
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);
  const [webhookPopoverOpen, setWebhookPopoverOpen] = useState(false);
  const webhookPopoverRef = useRef<HTMLDivElement>(null);
  const pendingHref = pendingNavigation?.fromPathname === pathname ? pendingNavigation.href : null;
  const activeHref = pendingHref ?? pathname;
  const active = dashboardNavItems.find((item) => activeHref.startsWith(item.href)) ?? dashboardNavItems[0];
  const initials = initialsForUser(user.name, user.email);
  const displayName = user.name || user.email || "User";

  useEffect(() => {
    if (!pendingNavigation) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setPendingNavigation(null);
    }, 15000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [pendingNavigation]);

  useEffect(() => {
    if (!webhookPopoverOpen) {
      return;
    }

    function closeOnOutsidePointerDown(event: PointerEvent) {
      if (!webhookPopoverRef.current?.contains(event.target as Node)) {
        setWebhookPopoverOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePointerDown);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointerDown);
    };
  }, [webhookPopoverOpen]);

  return (
    <ThemeProvider>
      <div className="flex h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text)]">
        <aside
          className={cn(
            "flex shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 ease-out",
            collapsed ? "w-14" : "w-[232px] 2xl:w-[300px]",
          )}
        >
          <div
            className={cn(
              "flex h-14 items-center border-b border-[var(--border)] box-border",
              collapsed ? "justify-center px-0" : "justify-between px-3 2xl:px-4",
            )}
          >
            {collapsed ? (
              <Button
                variant="ghost"
                onClick={() => {
                  actionLog();
                  setCollapsed(false);
                }}
                icon={<PanelLeftOpen className="size-3.5" />}
                className="rounded p-1 text-[color:var(--text-subtle)] transition"
                aria-label="Expand sidebar"
              />
            ) : (
              <Link href="/inbox" className="flex items-center gap-2" onClick={actionLog}>
                <span className="flex size-[26px] items-center justify-center rounded-[7px] bg-[var(--accent)] text-[var(--accent-contrast)]">
                  <Cpu className="size-[13px]" strokeWidth={2} />
                </span>
                <span className="text-sm font-bold text-[var(--text)]">
                  Aura<span className="text-[var(--accent)]">.</span>
                </span>
              </Link>
            )}
            {!collapsed ? (
              <Button
                variant="ghost"
                onClick={() => {
                  actionLog();
                  setCollapsed(true);
                }}
                icon={<PanelLeftClose className="size-3.5" />}
                className="rounded p-0.5 text-[color:var(--text-subtle)] transition"
                aria-label="Collapse sidebar"
              />
            ) : null}
          </div>

        <nav className="flex flex-1 flex-col gap-0.5 p-2 2xl:p-2.5">
          {dashboardNavItems.map((item) => {
            const isActive = activeHref.startsWith(item.href);
            const isPending = pendingHref === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={collapsed ? item.label : undefined}
                onClick={actionLog}
                onNavigate={() => {
                  if (!pathname.startsWith(item.href)) {
                    setPendingNavigation({ href: item.href, fromPathname: pathname });
                  }
                }}
                aria-current={isActive ? "page" : undefined}
                aria-busy={isPending || undefined}
                className={cn(
                  "group/nav-item relative flex w-full items-center rounded-[7px] text-xs transition duration-150",
                  collapsed ? "justify-center px-0 py-[9px]" : "justify-start gap-[9px] px-2.5 py-2",
                  isActive
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]",
                )}
              >
                <Icon className="size-[15px]" strokeWidth={1.6} />
                {!collapsed ? <span className={cn(isActive ? "font-semibold" : "font-normal")}>{item.label}</span> : null}
                {collapsed ? (
                  <span
                    className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 z-30 -translate-y-1/2 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] font-medium text-[var(--text)] opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-opacity duration-75 group-hover/nav-item:opacity-100 group-focus-visible/nav-item:opacity-100"
                    role="tooltip"
                  >
                    {item.label}
                  </span>
                ) : null}
                {!collapsed ? (
                  <span className="ml-auto flex min-w-4 items-center justify-end gap-2">
                    {item.badge ? (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-contrast)]">
                        {item.badge}
                      </span>
                    ) : null}
                    <NavPendingIndicator />
                  </span>
                ) : null}
                {isPending && collapsed ? (
                  <span className="absolute bottom-1.5 right-1.5 size-1.5 animate-pulse rounded-full bg-current opacity-70" />
                ) : null}
                {item.badge && collapsed ? <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[var(--accent)]" /> : null}
              </Link>
            );
          })}
        </nav>

        {collapsed ? (
          <div className="flex justify-center border-t border-[var(--border)] py-2.5">
            <form action={action} onSubmit={actionLog} className="group/signout relative">
              <Button
                type="submit"
                variant="ghost"
                icon={<LogOut className="size-3.5" />}
                className="size-8 rounded-md bg-[var(--error-soft)] p-0 text-[var(--error)] hover:bg-[var(--error-soft)]"
                aria-label="Sign out"
                title="Sign out"
              />
              <span
                className="pointer-events-none absolute left-[calc(100%+8px)] top-1/2 z-30 -translate-y-1/2 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] font-medium text-[var(--text)] opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-opacity duration-75 group-hover/signout:opacity-100 group-focus-within/signout:opacity-100"
                role="tooltip"
              >
                Sign out
              </span>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-2 border-t border-[var(--border)] px-3 py-3 2xl:px-4">
            <Button
              variant="soft"
              onClick={actionLog}
              className="flex size-7 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] font-bold text-[color:var(--accent)]"
              aria-label="Open profile"
            >
              {initials}
            </Button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-semibold text-[var(--text)]">{displayName}</div>
              <div className="truncate text-[12px] text-[var(--text-muted)]">{organization.name}</div>
            </div>
            <form action={action} onSubmit={actionLog} className="group/signout relative shrink-0">
              <Button
                type="submit"
                variant="ghost"
                icon={<LogOut className="size-4" />}
                className="size-9 rounded-md bg-[var(--error-soft)] p-0 text-[var(--error)] hover:bg-[var(--error-soft)]"
                aria-label="Sign out"
                title="Sign out"
              />
              <span
                className="pointer-events-none absolute bottom-[calc(100%+8px)] right-0 z-30 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] font-medium text-[var(--text)] opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-opacity duration-75 group-hover/signout:opacity-100 group-focus-within/signout:opacity-100"
                role="tooltip"
              >
                Sign out
              </span>
            </form>
          </div>
        )}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-4 2xl:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[var(--text)]">{active.label}</h1>
            <p className="truncate text-[12px] text-[var(--text-muted)]">{organization.name} · Telegram AI Agent</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 lg:gap-2.5">
            <div className="relative" ref={webhookPopoverRef}>
              <Button
                variant="soft"
                onClick={() => {
                  actionLog();
                  setWebhookPopoverOpen((isOpen) => !isOpen);
                }}
                className="flex items-center gap-1.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 py-1.5 2xl:px-2.5"
                aria-expanded={webhookPopoverOpen}
                aria-haspopup="menu"
              >
                <PulseDot colorClass="bg-[var(--accent)]" />
                <span className="hidden text-[12px] font-medium text-[var(--accent)] xl:inline">AI Agent Online</span>
              </Button>
              <TelegramWebhookPopover
                action={reregisterTelegramWebhookAction}
                isOpen={webhookPopoverOpen}
                onClose={() => setWebhookPopoverOpen(false)}
              />
            </div>
            <Button variant="icon" onClick={actionLog} icon={<Bell className="size-3.5" />} className="size-auto p-1.5" aria-label="Notifications" />
            <Button variant="icon" onClick={actionLog} icon={<Search className="size-3.5" />} className="size-auto p-1.5" aria-label="Search" />
            <ThemeToggle />
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
        </div>
      </div>
    </ThemeProvider>
  );
}
