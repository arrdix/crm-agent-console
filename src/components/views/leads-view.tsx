'use client'

import { Download, FileText, Filter, X } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { CSSProperties } from 'react'
import { useMemo, useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { InfoHint } from '@/components/ui/info-hint'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { LeadListItem, LeadListResult } from '@/lib/leads'
import type { Tone } from '@/lib/mock-data'
import { qualificationStatusColor } from '@/lib/qualification'
import { actionLog, cn } from '@/lib/utils'

type LeadTab = {
    label: string
    count: number
    predicate: (lead: LeadListItem) => boolean
}

const toneTextClass: Record<Tone, string> = {
    accent: 'text-[var(--accent)]',
    success: 'text-[var(--success)]',
    warn: 'text-[var(--warn)]',
    error: 'text-[var(--error)]',
    purple: 'text-[var(--purple)]',
    blue: 'text-[var(--blue)]',
    muted: 'text-[var(--text-muted)]',
}

const toneSoftClass: Record<Tone, string> = {
    accent: 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]',
    success: 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]',
    warn: 'border-[rgba(245,158,11,0.2)] bg-[var(--warn-soft)] text-[var(--warn)]',
    error: 'border-[rgba(239,68,68,0.2)] bg-[var(--error-soft)] text-[var(--error)]',
    purple: 'border-[rgba(167,139,250,0.22)] bg-[var(--purple-soft)] text-[var(--purple)]',
    blue: 'border-[rgba(96,165,250,0.22)] bg-[var(--blue-soft)] text-[var(--blue)]',
    muted: 'border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-muted)]',
}

const toneProgressClass: Record<Tone, string> = {
    accent: 'bg-[var(--accent)]',
    success: 'bg-[var(--success)]',
    warn: 'bg-[var(--warn)]',
    error: 'bg-[var(--error)]',
    purple: 'bg-[var(--purple)]',
    blue: 'bg-[var(--blue)]',
    muted: 'bg-[var(--text-muted)]',
}

function getInitials(name: string) {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
}

function getLeadScore(lead: LeadListItem) {
    const fieldScore = lead.customFields.find((field) => field.label === 'Intent score')?.value
    const rawScore = fieldScore ?? lead.value
    const score = Number.parseInt(rawScore, 10)

    return Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0
}

function qualificationStyle(lead: LeadListItem): CSSProperties {
    const colors = qualificationStatusColor(lead.qualificationStatus)

    return {
        backgroundColor: colors.backgroundColor,
        borderColor: colors.borderColor,
        color: colors.textColor,
    }
}

function qualificationProgressStyle(lead: LeadListItem): CSSProperties {
    return {
        backgroundColor: qualificationStatusColor(lead.qualificationStatus).progressColor,
    }
}

function qualificationTextStyle(lead: LeadListItem): CSSProperties {
    return {
        color: qualificationStatusColor(lead.qualificationStatus).progressColor,
    }
}

function getDocType(doc: string) {
    const extension = doc.split('.').pop()?.toUpperCase()
    return extension === 'DOCX' ? 'DOC' : extension || 'DOC'
}

function buildTabs(leads: LeadListItem[]): LeadTab[] {
    return [
        { label: 'All Leads', count: leads.length, predicate: () => true },
        {
            label: 'High Intent',
            count: leads.filter((lead) => lead.stage === 'High Intent').length,
            predicate: (lead) => lead.stage === 'High Intent',
        },
        {
            label: 'Medium Intent',
            count: leads.filter((lead) => lead.stage === 'Medium Intent').length,
            predicate: (lead) => lead.stage === 'Medium Intent',
        },
        {
            label: 'Closing',
            count: leads.filter((lead) => lead.stage === 'Closing').length,
            predicate: (lead) => lead.stage === 'Closing',
        },
        {
            label: 'Cold',
            count: leads.filter((lead) => ['Cold', 'New'].includes(lead.stage)).length,
            predicate: (lead) => ['Cold', 'New'].includes(lead.stage),
        },
    ]
}

function LeadCard({
    lead,
    selected,
    onSelect,
}: {
    lead: LeadListItem
    selected: boolean
    onSelect: () => void
}) {
    const score = getLeadScore(lead)
    const initials = getInitials(lead.name)

    return (
        <button
            type="button"
            onClick={onSelect}
            className={cn(
                'grid min-h-[170px] w-full grid-rows-[auto_1fr_auto] rounded-lg border bg-[var(--surface)] p-5 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]',
                selected
                    ? 'border-[var(--accent-border)] shadow-[0_0_0_1px_var(--accent-border)]'
                    : 'border-[var(--border)]',
            )}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-11">
                        <AvatarFallback
                            className={cn('border', toneSoftClass[lead.tone])}
                            style={qualificationStyle(lead)}
                        >
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0">
                        <span className="block truncate text-xs font-bold leading-tight text-[var(--text)]">
                            {lead.name}
                        </span>
                    </span>
                </div>
                <span className="text-right">
                    <span
                        className={cn(
                            'block text-xl font-extrabold leading-none',
                            toneTextClass[lead.tone],
                        )}
                        style={qualificationTextStyle(lead)}
                    >
                        {score}
                    </span>
                    <span className="block text-[10px] font-semibold text-[var(--text-subtle)]">
                        score
                    </span>
                </span>
            </div>

            <div className="mt-5 flex items-center">
                <Progress
                    value={score}
                    className="h-1"
                    indicatorClassName={toneProgressClass[lead.tone]}
                    indicatorStyle={qualificationProgressStyle(lead)}
                />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
                <Badge
                    tone={lead.tone}
                    className="border px-2.5 py-1 text-xs font-bold"
                    style={qualificationStyle(lead)}
                >
                    {lead.stage}
                </Badge>
                <span className="min-w-0 truncate text-right text-xs font-semibold text-[var(--text-subtle)]">
                    {lead.date}
                </span>
            </div>
        </button>
    )
}

function DetailRail({ lead, onClose }: { lead?: LeadListItem; onClose: () => void }) {
    if (!lead) {
        return (
            <aside className="border-l border-[var(--border)] bg-[var(--app-bg)] p-7">
                <EmptyState
                    title="Select a lead"
                    description="Choose a record to inspect."
                />
            </aside>
        )
    }

    const score = getLeadScore(lead)
    const acquired =
        lead.customFields.find((field) => field.label === 'First seen')?.value ?? lead.date

    return (
        <aside className="min-h-0 overflow-auto border-l border-[var(--border)] bg-[var(--app-bg)] px-4 py-4">
            <div className="mb-8 flex items-center justify-between gap-4">
                <h2 className="truncate text-sm font-bold text-[var(--text)]">{lead.name}</h2>
                    <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        onClick={onClose}
                        aria-label="Close lead detail"
                    >
                        <X className="size-5" />
                    </Button>
            </div>

            <dl className="space-y-0">
                {[
                    ['Phone', lead.phone],
                    ['Acquired', acquired],
                ].map(([label, value]) => (
                    <div
                        key={label}
                        className="flex items-center justify-between gap-5 border-b border-[var(--border)] py-2.5"
                    >
                        <dt className="text-xs font-semibold text-[var(--text-subtle)]">{label}</dt>
                        <dd className="min-w-0 truncate text-right text-xs font-bold text-[var(--text)]">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>

            <section className="mt-8">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    AI Qualification
                </h3>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                    <div className="flex items-center gap-4 pl-1">
                        <span
                            className={cn(
                                'text-2xl font-extrabold leading-none',
                                toneTextClass[lead.tone],
                            )}
                            style={qualificationTextStyle(lead)}
                        >
                            {score}
                        </span>
                        <span className="min-w-0">
                            <Badge
                                tone={lead.tone}
                                className="border px-2.5 py-1 text-xs font-bold"
                                style={qualificationStyle(lead)}
                            >
                                {lead.stage}
                            </Badge>
                            <span className="mt-1 block text-xs font-semibold text-[var(--text-muted)]">
                                AI-qualified
                                <InfoHint
                                    content="Score and stage come from conversation signals captured by the AI."
                                    label="AI qualification details"
                                    className="ml-1 align-middle"
                                />
                            </span>
                        </span>
                    </div>
                </div>
            </section>

            <section className="mt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
                    Docs Retrieved by AI
                </h3>
                <div className="space-y-2.5">
                    {lead.docs.length > 0 ? (
                        lead.docs.map((doc) => {
                            const type = getDocType(doc)
                            const isDoc = type === 'DOC'

                            return (
                                <Button
                                    key={doc}
                                    variant="soft"
                                    type="button"
                                    onClick={actionLog}
                                    className="flex h-auto w-full items-center justify-start gap-3 rounded-md border border-[var(--border)] px-4 py-3 text-left"
                                >
                                    <span
                                        className={cn(
                                            'flex h-6 min-w-9 items-center justify-center rounded text-[10px] font-extrabold',
                                            isDoc
                                                ? 'bg-[var(--blue-soft)] text-[var(--blue)]'
                                                : 'bg-[var(--error-soft)] text-[var(--error)]',
                                        )}
                                    >
                                        {type}
                                    </span>
                                    <span className="min-w-0 truncate text-xs font-semibold text-[var(--text-muted)]">
                                        {doc}
                                    </span>
                                </Button>
                            )
                        })
                    ) : (
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                                <FileText className="size-4" />
                                No documents used
                            </div>
                            <p className="text-[10px] leading-5 text-[var(--text-subtle)]">
                                Awaiting RAG evidence.
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </aside>
    )
}

export function LeadsView({ data }: { data: LeadListResult }) {
    const { leads } = data
    const router = useRouter()
    const searchParams = useSearchParams()
    const [selectedLeadId, setSelectedLeadId] = useState<string | undefined>(leads[0]?.id)
    const [activeTab, setActiveTab] = useState('All Leads')
    const tabs = useMemo(() => buildTabs(leads), [leads])
    const leadParam = searchParams.get('lead')
    const validLeadParam = leadParam && leads.some((lead) => lead.id === leadParam) ? leadParam : null
    const effectiveSelectedLeadId = validLeadParam ?? selectedLeadId
    const effectiveActiveTab = validLeadParam ? 'All Leads' : activeTab
    const activeTabData = tabs.find((tab) => tab.label === effectiveActiveTab) ?? tabs[0]
    const filteredLeads = activeTabData ? leads.filter(activeTabData.predicate) : leads
    const selectedLead = leads.find((lead) => lead.id === effectiveSelectedLeadId)

    return (
        <div
            className={cn(
                'grid h-full min-h-0 bg-[var(--app-bg)] max-lg:block max-lg:overflow-auto',
                selectedLead
                    ? 'grid-cols-[minmax(0,1fr)_420px] max-xl:grid-cols-[minmax(0,1fr)_360px]'
                    : 'grid-cols-1',
            )}
        >
            <section className="min-h-0 overflow-auto px-7 py-7 max-lg:overflow-visible max-sm:px-4">
                <div className="mb-6 flex items-end justify-between gap-4 max-md:flex-col max-md:items-start">
                    <div>
                        <h2 className="text-[14px] font-semibold text-[var(--text)]">
                            Leads & Pipeline
                        </h2>
                        <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                            {leads.length} contacts · AI-qualified
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={actionLog}
                            className="px-4 py-2 font-semibold"
                            icon={<Filter className="size-4" />}
                        >
                            Filter
                        </Button>
                        <Button
                            type="button"
                            onClick={actionLog}
                            className="px-4 py-2 font-bold"
                            icon={<Download className="size-4" />}
                        >
                            Export
                        </Button>
                    </div>
                </div>

                <Tabs
                    value={effectiveActiveTab}
                    onValueChange={(value) => {
                        setActiveTab(value)
                        if (validLeadParam) {
                            router.replace('/leads', { scroll: false })
                        }
                    }}
                    className="mb-6"
                >
                    <TabsList>
                        {tabs.map((tab) => (
                            <TabsTrigger
                                key={tab.label}
                                value={tab.label}
                                onClick={actionLog}
                            >
                                {tab.label}
                                <span className="rounded bg-[rgba(255,255,255,0.07)] px-1.5 py-0.5 text-[10px] font-extrabold text-inherit opacity-80">
                                    {tab.count}
                                </span>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>

                {filteredLeads.length > 0 ? (
                    <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                        {filteredLeads.map((lead) => (
                            <LeadCard
                                key={lead.id}
                                lead={lead}
                                selected={lead.id === selectedLead?.id}
                                onSelect={() => {
                                    actionLog()
                                    setSelectedLeadId(lead.id)
                                    router.replace(`/leads?lead=${encodeURIComponent(lead.id)}`, {
                                        scroll: false,
                                    })
                                }}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-10">
                        <EmptyState
                            title="No leads"
                            description="New messaging conversations will appear here."
                        />
                    </div>
                )}
            </section>

            {selectedLead ? (
                <DetailRail
                    lead={selectedLead}
                    onClose={() => {
                        setSelectedLeadId(undefined)
                        router.replace('/leads', { scroll: false })
                    }}
                />
            ) : null}
        </div>
    )
}
