'use client'

import { Download, FileText, Filter, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import type { LeadListItem, LeadListResult } from '@/lib/leads'
import type { Tone } from '@/lib/mock-data'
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

function getSourceLabel(source: string) {
    return source === 'Telegram' ? 'WhatsApp Link' : source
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
            count: leads.filter((lead) => getLeadScore(lead) >= 70).length,
            predicate: (lead) => getLeadScore(lead) >= 70,
        },
        {
            label: 'Booked',
            count: leads.filter((lead) => ['Booked', 'Qualified'].includes(lead.stage)).length,
            predicate: (lead) => ['Booked', 'Qualified'].includes(lead.stage),
        },
        {
            label: 'Support',
            count: leads.filter((lead) => ['Support', 'Handoff'].includes(lead.stage)).length,
            predicate: (lead) => ['Support', 'Handoff'].includes(lead.stage),
        },
        {
            label: 'Cold',
            count: leads.filter((lead) => getLeadScore(lead) < 35 || lead.stage === 'New').length,
            predicate: (lead) => getLeadScore(lead) < 35 || lead.stage === 'New',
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
                    ? 'border-[rgba(102,232,203,0.45)] shadow-[0_0_0_1px_rgba(102,232,203,0.18)]'
                    : 'border-[var(--border)]',
            )}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <span
                        className={cn(
                            'flex size-11 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                            toneSoftClass[lead.tone],
                        )}
                    >
                        {initials}
                    </span>
                    <span className="min-w-0">
                        <span className="block truncate text-xs font-bold leading-tight text-[var(--text)]">
                            {lead.name}
                        </span>
                        <span className="mt-1 block truncate text-xs font-semibold leading-tight text-[var(--text-muted)]">
                            {lead.company}
                        </span>
                    </span>
                </div>
                <span className="text-right">
                    <span
                        className={cn(
                            'block text-xl font-extrabold leading-none',
                            toneTextClass[lead.tone],
                        )}
                    >
                        {score}
                    </span>
                    <span className="block text-[10px] font-semibold text-[var(--text-subtle)]">
                        score
                    </span>
                </span>
            </div>

            <div className="mt-5 flex items-center">
                <span className="h-1 w-full overflow-hidden rounded-full bg-[var(--border)]">
                    <span
                        className={cn('block h-full rounded-full', toneProgressClass[lead.tone])}
                        style={{ width: `${score}%` }}
                    />
                </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
                <span
                    className={cn(
                        'rounded px-2.5 py-1 text-xs font-bold',
                        toneSoftClass[lead.tone],
                    )}
                >
                    {lead.stage}
                </span>
                <span className="min-w-0 truncate text-right text-xs font-semibold text-[var(--text-subtle)]">
                    {getSourceLabel(lead.source)}{' '}
                    <span className="px-1 text-[var(--text-subtle)]">·</span> {lead.date}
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
                    description="Lead details will appear after records are available."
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
                <button
                    type="button"
                    onClick={onClose}
                    className="text-[var(--text-subtle)] transition hover:text-[var(--text-muted)]"
                    aria-label="Close lead detail"
                >
                    <X className="size-5" />
                </button>
            </div>

            <dl className="space-y-0">
                {[
                    ['Phone', lead.phone],
                    ['Company', lead.company],
                    ['Source', getSourceLabel(lead.source)],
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
                        >
                            {score}
                        </span>
                        <span className="min-w-0">
                            <span
                                className={cn(
                                    'inline-flex rounded px-2.5 py-1 text-xs font-bold',
                                    toneSoftClass[lead.tone],
                                )}
                            >
                                {lead.stage}
                            </span>
                            <span className="mt-1 block text-xs font-semibold text-[var(--text-muted)]">
                                Based on conversation analysis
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
                                <button
                                    key={doc}
                                    type="button"
                                    onClick={actionLog}
                                    className="flex w-full items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-3 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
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
                                </button>
                            )
                        })
                    ) : (
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                                <FileText className="size-4" />
                                No documents used
                            </div>
                            <p className="text-[10px] leading-5 text-[var(--text-subtle)]">
                                RAG evidence will appear after AI replies retrieve knowledge
                                sources.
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
    const [selectedLeadId, setSelectedLeadId] = useState<string | undefined>(leads[0]?.id)
    const [activeTab, setActiveTab] = useState('All Leads')
    const tabs = useMemo(() => buildTabs(leads), [leads])
    const activeTabData = tabs.find((tab) => tab.label === activeTab) ?? tabs[0]
    const filteredLeads = activeTabData ? leads.filter(activeTabData.predicate) : leads
    const selectedLead = leads.find((lead) => lead.id === selectedLeadId)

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
                        <button
                            type="button"
                            onClick={actionLog}
                            className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                        >
                            <Filter className="size-4" />
                            Filter
                        </button>
                        <button
                            type="button"
                            onClick={actionLog}
                            className="inline-flex items-center gap-2 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-bold text-[var(--accent)] transition hover:bg-[var(--accent-strong)]"
                        >
                            <Download className="size-4" />
                            Export
                        </button>
                    </div>
                </div>

                <div className="mb-6 flex flex-wrap gap-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.label}
                            type="button"
                            onClick={() => {
                                actionLog()
                                setActiveTab(tab.label)
                            }}
                            className={cn(
                                'inline-flex min-h-9 items-center gap-2 rounded-md px-5 text-xs font-medium transition',
                                activeTab === tab.label
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                    : 'bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]',
                            )}
                        >
                            {tab.label}
                            <span className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-inherit opacity-80 bg-[rgba(255,255,255,0.07)]">
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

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
                                }}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-10">
                        <EmptyState
                            title="No leads"
                            description="New Telegram conversations will appear here after the webhook receives messages."
                        />
                    </div>
                )}
            </section>

            {selectedLead ? (
                <DetailRail lead={selectedLead} onClose={() => setSelectedLeadId(undefined)} />
            ) : null}
        </div>
    )
}
