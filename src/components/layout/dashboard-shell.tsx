"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Cpu, LogOut, PanelLeftClose, PanelLeftOpen, Search, Settings } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { PulseDot } from "@/components/ui/pulse-dot";
import { actionLog, cn } from "@/lib/utils";
import { dashboardNavItems } from "./nav-items";

type DashboardShellProps = {
  action: (formData: FormData) => void;
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
  };
  organization: {
    name: string;
  };
};

function initialsForUser(name: string | null | undefined, email: string | null | undefined) {
  const source = name?.trim() || email?.trim() || "User";
  const words = source.split(/\s+/).filter(Boolean);

  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

export function DashboardShell({ action, children, organization, user }: DashboardShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const active = dashboardNavItems.find((item) => pathname.startsWith(item.href)) ?? dashboardNavItems[0];
  const initials = initialsForUser(user.name, user.email);
  const displayName = user.name || user.email || "User";

  return (
    <ThemeProvider>
      <div className="flex h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text)]">
        <aside
          className={cn(
            "flex shrink-0 flex-col border-r border-[var(--border)] transition-[width] duration-200 ease-out",
            collapsed ? "w-14" : "w-[300px]",
          )}
        >
          <div
            className={cn(
              "flex h-14 items-center border-b border-[var(--border)] box-border",
              collapsed ? "justify-center px-0" : "justify-between px-4",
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

        <nav className="flex flex-1 flex-col gap-0.5 p-2.5">
          {dashboardNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                onClick={actionLog}
                className={cn(
                  "relative flex w-full items-center rounded-[7px] text-xs transition duration-150",
                  collapsed ? "justify-center px-0 py-[9px]" : "justify-start gap-[9px] px-2.5 py-2",
                  isActive
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]",
                )}
              >
                <Icon className="size-[15px]" strokeWidth={1.6} />
                {!collapsed ? <span className={cn(isActive ? "font-semibold" : "font-normal")}>{item.label}</span> : null}
                {item.badge && !collapsed ? (
                  <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-contrast)]">
                    {item.badge}
                  </span>
                ) : null}
                {item.badge && collapsed ? <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[var(--accent)]" /> : null}
              </Link>
            );
          })}
        </nav>

        {collapsed ? (
          <div className="flex justify-center border-t border-[var(--border)] py-2.5">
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
          </div>
        ) : (
          <div className="flex items-center gap-2 border-t border-[var(--border)] px-4 py-3">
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
            <Link href="/vault" className="text-[var(--text-subtle)] transition hover:text-[var(--text-muted)]" aria-label="Settings">
              <Settings className="size-[13px]" />
            </Link>
            <form action={action} onSubmit={actionLog}>
              <Button
                type="submit"
                variant="ghost"
                icon={<LogOut className="size-[13px]" />}
                className="rounded p-1 text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
                aria-label="Sign out"
                title="Sign out"
              />
            </form>
          </div>
        )}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-6">
          <div>
            <h1 className="text-sm font-semibold text-[var(--text)]">{active.label}</h1>
            <p className="text-[12px] text-[var(--text-muted)]">{organization.name} · Telegram AI Agent</p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="soft"
              onClick={actionLog}
              className="flex items-center gap-1.5 rounded-md border border-[var(--success-border)] bg-[var(--success-soft)] px-2.5 py-1.5"
            >
              <PulseDot />
              <span className="text-[12px] font-medium text-[var(--success)]">AI Agent Online</span>
            </Button>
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
