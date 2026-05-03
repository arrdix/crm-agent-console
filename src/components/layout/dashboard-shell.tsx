'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Building2, Check, ChevronsUpDown, Cpu, LoaderCircle, LogOut, Search } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { ThemeSettingsPopover } from '@/components/theme/theme-settings-popover'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { KnowledgePromptArtwork } from '@/components/ui/knowledge-prompt-artwork'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { PulseDot } from '@/components/ui/pulse-dot'
import { ToastProvider } from '@/components/ui/toast-provider'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { actionLog, cn } from '@/lib/utils'
import { MessageNotificationWatcher } from './message-notification-watcher'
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
    hasKnowledgeSources: boolean
}

type PendingNavigation = {
    href: string
    fromPathname: string
}

type GlobalSearchResult = {
    id: string
    type: 'page' | 'lead' | 'conversation' | 'knowledge' | 'trace'
    group: 'Pages' | 'Leads' | 'Conversations' | 'Knowledge Sources' | 'Pipeline Traces'
    title: string
    subtitle: string
    href: string
    keywords: string[]
    status?: string
}

const searchGroupOrder: GlobalSearchResult['group'][] = [
    'Pages',
    'Leads',
    'Conversations',
    'Knowledge Sources',
    'Pipeline Traces',
]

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
    const [open, setOpen] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const formRef = useRef<HTMLFormElement>(null)
    const currentOrganization =
        organizations.find((option) => option.id === currentOrganizationId) ?? organizations[0]

    function selectOrganization(organizationId: string) {
        setOpen(false)

        if (organizationId === currentOrganizationId || !inputRef.current) {
            return
        }

        inputRef.current.value = organizationId
        formRef.current?.requestSubmit()
    }

    return (
        <form
            ref={formRef}
            action={action}
            onSubmit={actionLog}
            className="relative flex items-center"
        >
            <input
                ref={inputRef}
                type="hidden"
                name="organizationId"
                defaultValue={currentOrganizationId}
            />
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        aria-label="Switch company"
                        className="h-8 max-w-[150px] justify-between bg-[var(--surface-raised)] px-2 text-[12px] text-[var(--text)] hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)] sm:max-w-[190px] xl:max-w-[220px] 2xl:max-w-[280px]"
                    >
                        <Building2
                            className="size-3.5 shrink-0 text-[var(--text-muted)]"
                            aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 truncate text-left">
                            {currentOrganization?.name ?? 'Select company'}
                        </span>
                        <ChevronsUpDown
                            className="size-3.5 shrink-0 text-[var(--text-muted)]"
                            aria-hidden="true"
                        />
                    </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-[min(18rem,calc(100vw-1rem))] p-0">
                    <Command defaultValue={currentOrganizationId}>
                        <CommandInput placeholder="Search company..." />
                        <CommandList>
                            <CommandEmpty>No company found.</CommandEmpty>
                            <CommandGroup>
                                {organizations.map((option) => (
                                    <CommandItem
                                        key={option.id}
                                        value={option.id}
                                        keywords={[option.name]}
                                        onSelect={selectOrganization}
                                    >
                                        <Check
                                            className={cn(
                                                'text-[var(--accent)]',
                                                option.id === currentOrganizationId
                                                    ? 'opacity-100'
                                                    : 'opacity-0',
                                            )}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">{option.name}</span>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </form>
    )
}

function GlobalSearchButton() {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<GlobalSearchResult[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.isComposing) {
                return
            }

            if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                setOpen(true)
            }
        }

        window.addEventListener('keydown', onKeyDown)
        return () => {
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [])

    useEffect(() => {
        if (!open) {
            return
        }

        const controller = new AbortController()
        const timeoutId = window.setTimeout(() => {
            setLoading(true)
            setError(null)

            fetch(`/api/search?q=${encodeURIComponent(query)}`, {
                signal: controller.signal,
                headers: { Accept: 'application/json' },
            })
                .then((response) => {
                    if (!response.ok) {
                        throw new Error('Search failed.')
                    }

                    return response.json() as Promise<{ results?: GlobalSearchResult[] }>
                })
                .then((data) => {
                    setResults(Array.isArray(data.results) ? data.results : [])
                })
                .catch((fetchError) => {
                    if (fetchError instanceof DOMException && fetchError.name === 'AbortError') {
                        return
                    }

                    setResults([])
                    setError('Search is unavailable right now.')
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setLoading(false)
                    }
                })
        }, 200)

        return () => {
            controller.abort()
            window.clearTimeout(timeoutId)
        }
    }, [open, query])

    function selectResult(result: GlobalSearchResult) {
        actionLog()
        setOpen(false)
        router.push(result.href)
    }

    const groupedResults = searchGroupOrder
        .map((group) => ({
            group,
            results: results.filter((result) => result.group === group),
        }))
        .filter((group) => group.results.length > 0)

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <Button
                variant="icon"
                onClick={() => {
                    actionLog()
                    setOpen(true)
                }}
                icon={<Search className="size-3.5" />}
                className="size-auto p-1.5"
                aria-label="Search"
                title="Search (Cmd/Ctrl+K)"
            />
            <DialogContent className="max-w-xl p-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>Search Aura</DialogTitle>
                    <DialogDescription>
                        Search pages, leads, conversations, knowledge sources, and pipeline traces.
                    </DialogDescription>
                </DialogHeader>
                <Command shouldFilter={false}>
                    <CommandInput
                        autoFocus
                        value={query}
                        onValueChange={setQuery}
                        placeholder="Search Aura..."
                    />
                    <CommandList className="max-h-[420px]">
                        {loading ? (
                            <div className="flex items-center gap-2 px-3 py-3 text-xs text-[var(--text-muted)]">
                                <LoaderCircle
                                    className="size-3.5 animate-spin"
                                    aria-hidden="true"
                                />
                                Searching...
                            </div>
                        ) : null}
                        {error ? (
                            <div className="px-3 py-3 text-xs text-[var(--error)]">{error}</div>
                        ) : null}
                        {!loading && !error && groupedResults.length === 0 ? (
                            <CommandEmpty>No results found.</CommandEmpty>
                        ) : null}
                        {groupedResults.map((group, index) => (
                            <div key={group.group}>
                                {index > 0 ? (
                                    <CommandSeparator className="my-1 h-px bg-[var(--border)]" />
                                ) : null}
                                <CommandGroup heading={group.group}>
                                    {group.results.map((result) => (
                                        <CommandItem
                                            key={result.id}
                                            value={`${result.title} ${result.subtitle} ${result.keywords.join(' ')}`}
                                            onSelect={() => selectResult(result)}
                                            className="items-start py-2"
                                        >
                                            <Search className="mt-0.5 size-3.5 text-[var(--text-subtle)]" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-semibold text-[var(--text)]">
                                                    {result.title}
                                                </span>
                                                <span className="mt-0.5 block truncate text-[12px] text-[var(--text-muted)]">
                                                    {result.subtitle}
                                                </span>
                                            </span>
                                            {result.status ? (
                                                <span className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--text-subtle)]">
                                                    {result.status}
                                                </span>
                                            ) : null}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </div>
                        ))}
                    </CommandList>
                </Command>
            </DialogContent>
        </Dialog>
    )
}

export function DashboardShell({
    action,
    children,
    hasKnowledgeSources,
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
    const [knowledgePromptOrganizationId, setKnowledgePromptOrganizationId] = useState<
        string | null
    >(null)
    const dismissedKnowledgePromptOrganizationsRef = useRef(new Set<string>())
    const agentOnline = organization.isAgentOnline
    const pendingHref = pendingNavigation?.fromPathname === pathname ? pendingNavigation.href : null
    const activeHref = pendingHref ?? pathname
    const active =
        dashboardNavItems.find((item) => activeHref.startsWith(item.href)) ?? dashboardNavItems[0]
    const initials = initialsForUser(user.name, user.email)
    const displayName = user.name || user.email || 'User'
    const canSwitchOrganizations = user.role === 'superadmin' && organizationOptions.length > 0
    const canShowKnowledgePrompt = !hasKnowledgeSources && !pathname.startsWith('/vault')
    const knowledgePromptOpen =
        canShowKnowledgePrompt && knowledgePromptOrganizationId === organization.id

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

    useEffect(() => {
        if (
            !canShowKnowledgePrompt ||
            knowledgePromptOrganizationId === organization.id ||
            dismissedKnowledgePromptOrganizationsRef.current.has(organization.id)
        ) {
            return
        }

        const timeoutId = window.setTimeout(() => {
            setKnowledgePromptOrganizationId(organization.id)
        }, 3000)

        return () => {
            window.clearTimeout(timeoutId)
        }
    }, [canShowKnowledgePrompt, knowledgePromptOrganizationId, organization.id])

    return (
        <ThemeProvider>
            <TooltipProvider>
                <ToastProvider>
                    <MessageNotificationWatcher organizationId={organization.id} />
                    <Dialog
                        open={knowledgePromptOpen}
                        onOpenChange={(open) => {
                            if (open) {
                                setKnowledgePromptOrganizationId(organization.id)
                                return
                            }

                            dismissedKnowledgePromptOrganizationsRef.current.add(organization.id)
                            setKnowledgePromptOrganizationId(null)
                        }}
                    >
                        <DialogContent className="max-w-[460px] p-5 sm:p-6">
                            <KnowledgePromptArtwork variant="empty" />
                            <DialogHeader className="text-center">
                                <DialogTitle className="text-base">
                                    No knowledge yet
                                </DialogTitle>
                                <DialogDescription className="mx-auto max-w-sm">
                                    Add knowledge sources so the agent can answer with the right
                                    company context and work well.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="mt-5 flex justify-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        actionLog()
                                        dismissedKnowledgePromptOrganizationsRef.current.add(
                                            organization.id,
                                        )
                                        setKnowledgePromptOrganizationId(null)
                                    }}
                                >
                                    Later
                                </Button>
                                <Button asChild>
                                    <Link
                                        href="/vault"
                                        onClick={() => {
                                            actionLog()
                                            dismissedKnowledgePromptOrganizationsRef.current.add(
                                                organization.id,
                                            )
                                            setKnowledgePromptOrganizationId(null)
                                        }}
                                    >
                                        Add knowledge
                                    </Link>
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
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
                                            <Icon
                                                className="size-[15px] shrink-0"
                                                strokeWidth={1.6}
                                            />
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
                                                {item.badgeLabel ? (
                                                    <span className="max-w-[7.5rem] truncate rounded-full border border-[var(--border-strong)] bg-[var(--surface-raised)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                                        {item.badgeLabel}
                                                    </span>
                                                ) : null}
                                                <NavPendingIndicator />
                                            </span>
                                            {isPending && !sidebarExpanded ? (
                                                <span className="absolute bottom-1.5 right-1.5 size-1.5 animate-pulse rounded-full bg-current opacity-70" />
                                            ) : null}
                                            {(item.badge || item.badgeLabel) && !sidebarExpanded ? (
                                                <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[var(--accent)]" />
                                            ) : null}
                                        </Link>
                                    )
                                })}
                            </nav>

                            <div className="flex items-center gap-2 border-t border-[var(--border)] px-3 py-3 2xl:px-4">
                                <Button
                                    asChild
                                    variant="ghost"
                                    className="size-7 rounded-full p-0"
                                    aria-label="Open profile"
                                >
                                    <Avatar className="size-7">
                                        <AvatarFallback className="text-[11px]">
                                            {initials}
                                        </AvatarFallback>
                                    </Avatar>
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
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <form
                                            action={action}
                                            onSubmit={actionLog}
                                            className={cn(
                                                'shrink-0 opacity-0 transition-opacity duration-150',
                                                sidebarExpanded && 'opacity-100',
                                            )}
                                        >
                                            <Button
                                                type="submit"
                                                variant="ghost"
                                                icon={<LogOut className="size-4" />}
                                                className="size-9 rounded-md bg-[var(--error-soft)] p-0 text-[var(--error)] hover:bg-[var(--error-soft)]"
                                                aria-label="Sign out"
                                            />
                                        </form>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">Sign out</TooltipContent>
                                </Tooltip>
                            </div>
                        </aside>

                        <div className="flex min-w-0 flex-1 flex-col overflow-hidden pl-[84px]">
                            <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-4 2xl:px-6">
                                <div className="min-w-0">
                                    <h1 className="truncate text-sm font-semibold text-[var(--text)]">
                                        {active.label}
                                    </h1>
                                    <p className="truncate text-[12px] text-[var(--text-muted)]">
                                        {organization.name}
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
                                    {/* TODO: Implement the alert/notification header control when notifications are ready. */}
                                    <GlobalSearchButton />
                                    <ThemeSettingsPopover />
                                </div>
                            </header>
                            <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
                        </div>
                    </div>
                </ToastProvider>
            </TooltipProvider>
        </ThemeProvider>
    )
}
