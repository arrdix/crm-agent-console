'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Building2, ChevronDown, Cpu, LoaderCircle, LogOut, Search } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { Button } from '@/components/ui/button'
import { PulseDot } from '@/components/ui/pulse-dot'
import { actionLog, cn } from '@/lib/utils'
import { dashboardNavItems } from './nav-items'

type DashboardShellProps = {
    action: (formData: FormData) => void
    children: ReactNode
    switchOrganizationAction: (formData: FormData) => void
    toggleAgentOnlineAction: (formData: FormData) => void
    user: {
        name?: string | null
        email?: string | null
        role: 'user' | 'superadmin'
    }
    organization: {
        id: string
        name: string
        isAgentOnline: boolean
    }
    organizationOptions: Array<{
        id: string
        name: string
    }>
}

type PendingNavigation = {
    href: string
    fromPathname: string
}

function initialsForUser(name: string | null | undefined, email: string | null | undefined) {
    const source = name?.trim() || email?.trim() || 'User'
    const words = source.split(/\s+/).filter(Boolean)

    if (words.length >= 2) {
        return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase()
    }

    return source.slice(0, 2).toUpperCase()
}

function NavPendingIndicator() {
    const { pending } = useLinkStatus()

    return (
        <span
            aria-hidden="true"
            className={cn(
                'size-1.5 shrink-0 rounded-full bg-current opacity-0 transition-opacity duration-150',
                pending && 'animate-pulse opacity-70',
            )}
        />
    )
}

function AgentOnlineToggleButton({ agentOnline }: { agentOnline: boolean }) {
    const { pending } = useFormStatus()
    const label = agentOnline ? 'AI Agent Online' : 'AI Agent Offline'
    const pendingLabel = 'Switching Status'

    return (
        <button
            type="submit"
            disabled={pending}
            aria-busy={pending || undefined}
            className={cn(
                'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[12px] font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:opacity-70 2xl:px-2.5',
                agentOnline
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-transparent bg-[var(--error-soft)] text-[var(--error)]',
            )}
            aria-label={pending ? pendingLabel : label}
            title={pending ? pendingLabel : label}
        >
            {pending ? (
                <LoaderCircle className="size-3 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
                <PulseDot colorClass={agentOnline ? 'bg-[var(--accent)]' : 'bg-[var(--error)]'} />
            )}
            <span className="hidden xl:inline">{pending ? pendingLabel : label}</span>
        </button>
    )
}

function CompanySwitcher({
    action,
    currentOrganizationId,
    organizations,
}: {
    action: (formData: FormData) => void
    currentOrganizationId: string
    organizations: Array<{ id: string; name: string }>
}) {
    return (
        <form
            action={action}
            onSubmit={actionLog}
            className="relative flex items-center"
        >
            <Building2
                className="pointer-events-none absolute left-2.5 size-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
            />
            <select
                name="organizationId"
                defaultValue={currentOrganizationId}
                onChange={(event) => {
                    actionLog()
                    event.currentTarget.form?.requestSubmit()
                }}
                aria-label="Switch company"
                className="h-8 max-w-[150px] appearance-none truncate rounded-md border border-[var(--border)] bg-[var(--surface-raised)] py-1 pl-8 pr-7 text-[12px] font-medium text-[var(--text)] outline-none transition hover:border-[var(--accent-border)] focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-soft)] sm:max-w-[190px] xl:max-w-[220px] 2xl:max-w-[280px]"
            >
                {organizations.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.name}
                    </option>
                ))}
            </select>
            <ChevronDown
                className="pointer-events-none absolute right-2.5 size-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
            />
        </form>
    )
}

export function DashboardShell({
    action,
    children,
    organization,
    organizationOptions,
    switchOrganizationAction,
    toggleAgentOnlineAction,
    user,
}: DashboardShellProps) {
    const pathname = usePathname()
    const [sidebarExpanded, setSidebarExpanded] = useState(false)
    const [sidebarHoverLocked, setSidebarHoverLocked] = useState(false)
    const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null)
    const agentOnline = organization.isAgentOnline
    const pendingHref = pendingNavigation?.fromPathname === pathname ? pendingNavigation.href : null
    const activeHref = pendingHref ?? pathname
    const active =
        dashboardNavItems.find((item) => activeHref.startsWith(item.href)) ?? dashboardNavItems[0]
    const initials = initialsForUser(user.name, user.email)
    const displayName = user.name || user.email || 'User'
    const canSwitchOrganizations = user.role === 'superadmin' && organizationOptions.length > 0

    useEffect(() => {
        if (!pendingNavigation) {
            return
        }

        const timeoutId = window.setTimeout(() => {
            setPendingNavigation(null)
        }, 15000)

        return () => {
            window.clearTimeout(timeoutId)
        }
    }, [pendingNavigation])

    return (
        <ThemeProvider>
            <div className="relative flex h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text)]">
                <aside
                    onMouseEnter={() => {
                        if (!sidebarHoverLocked) {
                            setSidebarExpanded(true)
                        }
                    }}
                    onMouseLeave={() => {
                        setSidebarHoverLocked(false)
                        setSidebarExpanded(false)
                    }}
                    onFocus={() => {
                        if (!sidebarHoverLocked) {
                            setSidebarExpanded(true)
                        }
                    }}
                    className={cn(
                        'absolute bottom-3 left-3 top-3 z-40 flex w-14 flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-[0_18px_48px_rgba(0,0,0,0.28)] transition-[width,box-shadow] duration-200 ease-out',
                        sidebarExpanded &&
                            'w-[232px] shadow-[0_24px_72px_rgba(0,0,0,0.36)] 2xl:w-[300px]',
                    )}
                >
                    <div className="box-border flex h-14 items-center border-b border-[var(--border)] px-3">
                        <Link
                            href="/inbox"
                            className="flex min-w-0 items-center gap-2"
                            onClick={actionLog}
                        >
                            <span className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] bg-[var(--accent)] text-[var(--accent-contrast)]">
                                <Cpu className="size-[13px]" strokeWidth={2} />
                            </span>
                            <span
                                className={cn(
                                    'whitespace-nowrap text-sm font-bold text-[var(--text)] opacity-0 transition-opacity duration-150',
                                    sidebarExpanded && 'opacity-100',
                                )}
                            >
                                Aura<span className="text-[var(--accent)]">.</span>
                            </span>
                        </Link>
                    </div>

                    <nav className="flex flex-1 flex-col gap-0.5 p-2 2xl:p-2.5">
                        {dashboardNavItems.map((item) => {
                            const isActive = activeHref.startsWith(item.href)
                            const isPending = pendingHref === item.href
                            const Icon = item.icon
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-label={item.label}
                                    onClick={() => {
                                        actionLog()
                                        setSidebarHoverLocked(true)
                                        setSidebarExpanded(false)
                                    }}
                                    onNavigate={() => {
                                        if (!pathname.startsWith(item.href)) {
                                            setPendingNavigation({
                                                href: item.href,
                                                fromPathname: pathname,
                                            })
                                        }
                                    }}
                                    aria-current={isActive ? 'page' : undefined}
                                    aria-busy={isPending || undefined}
                                    className={cn(
                                        'relative flex w-full items-center rounded-[7px] px-2.5 py-2 text-xs transition duration-150',
                                        isActive
                                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                            : 'text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]',
                                    )}
                                >
                                    <Icon className="size-[15px] shrink-0" strokeWidth={1.6} />
                                    <span
                                        className={cn(
                                            'ml-[9px] whitespace-nowrap opacity-0 transition-opacity duration-150',
                                            sidebarExpanded && 'opacity-100',
                                            isActive ? 'font-semibold' : 'font-normal',
                                        )}
                                    >
                                        {item.label}
                                    </span>
                                    <span
                                        className={cn(
                                            'ml-auto flex min-w-4 items-center justify-end gap-2 opacity-0 transition-opacity duration-150',
                                            sidebarExpanded && 'opacity-100',
                                        )}
                                    >
                                        {item.badge ? (
                                            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-contrast)]">
                                                {item.badge}
                                            </span>
                                        ) : null}
                                        <NavPendingIndicator />
                                    </span>
                                    {isPending && !sidebarExpanded ? (
                                        <span className="absolute bottom-1.5 right-1.5 size-1.5 animate-pulse rounded-full bg-current opacity-70" />
                                    ) : null}
                                    {item.badge && !sidebarExpanded ? (
                                        <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[var(--accent)]" />
                                    ) : null}
                                </Link>
                            )
                        })}
                    </nav>

                    <div className="flex items-center gap-2 border-t border-[var(--border)] px-3 py-3 2xl:px-4">
                        <Button
                            variant="soft"
                            onClick={actionLog}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] font-bold text-[color:var(--accent)]"
                            aria-label="Open profile"
                        >
                            {initials}
                        </Button>
                        <div
                            className={cn(
                                'min-w-0 flex-1 opacity-0 transition-opacity duration-150',
                                sidebarExpanded && 'opacity-100',
                            )}
                        >
                            <div className="truncate text-[12px] font-semibold text-[var(--text)]">
                                {displayName}
                            </div>
                            <div className="truncate text-[12px] text-[var(--text-muted)]">
                                {organization.name}
                            </div>
                        </div>
                        <form
                            action={action}
                            onSubmit={actionLog}
                            className={cn(
                                'group/signout relative shrink-0 opacity-0 transition-opacity duration-150',
                                sidebarExpanded && 'opacity-100',
                            )}
                        >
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
                </aside>

                <div className="flex min-w-0 flex-1 flex-col overflow-hidden pl-[84px]">
                    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-4 2xl:px-6">
                        <div className="min-w-0">
                            <h1 className="truncate text-sm font-semibold text-[var(--text)]">
                                {active.label}
                            </h1>
                            <p className="truncate text-[12px] text-[var(--text-muted)]">
                                {organization.name} · Telegram AI Agent
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 lg:gap-2.5">
                            <form
                                action={toggleAgentOnlineAction}
                                onSubmit={() => {
                                    actionLog()
                                }}
                                className="relative"
                            >
                                <AgentOnlineToggleButton agentOnline={agentOnline} />
                            </form>
                            {canSwitchOrganizations ? (
                                <CompanySwitcher
                                    action={switchOrganizationAction}
                                    currentOrganizationId={organization.id}
                                    organizations={organizationOptions}
                                />
                            ) : null}
                            <Button
                                variant="icon"
                                onClick={actionLog}
                                icon={<Bell className="size-3.5" />}
                                className="size-auto p-1.5"
                                aria-label="Notifications"
                            />
                            <Button
                                variant="icon"
                                onClick={actionLog}
                                icon={<Search className="size-3.5" />}
                                className="size-auto p-1.5"
                                aria-label="Search"
                            />
                            <ThemeToggle />
                        </div>
                    </header>
                    <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
                </div>
            </div>
        </ThemeProvider>
    )
}
