'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    useActionState,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
    type ReactNode,
} from 'react'
import { ArrowLeft, Check, Eye, FileText, Megaphone, Save, Star, Table2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { InfoHint } from '@/components/ui/info-hint'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useToast } from '@/components/ui/toast-provider'
import {
    createDocumentTemplate,
    updateDocumentTemplate,
    type TemplateMutationState,
} from '@/app/(dashboard)/templates/actions'
import type { DocumentTemplateView } from '@/lib/document-templates'
import type {
    StarterDocumentTemplatePreset,
    StarterDocumentTemplateType,
    Tone,
} from '@/lib/template-starters'
import type { InvoiceData, InvoicePdfTemplateId } from '@/lib/pdf/invoice'
import type { OfferingData, OfferingPdfTemplateId } from '@/lib/pdf/offering'
import type { PromotionalData, PromotionalPdfTemplateId } from '@/lib/pdf/promotional'
import { actionLog, cn } from '@/lib/utils'

type TypeOption = {
    value: StarterDocumentTemplateType
    label: string
    description: string
    tone: Tone
    icon: ComponentType<{ className?: string; strokeWidth?: number }>
}

const typeOptions: TypeOption[] = [
    {
        value: 'offering_letter',
        label: 'Product Offering Letter',
        description: 'Prepare a proposal for a qualified lead.',
        tone: 'accent',
        icon: FileText,
    },
    {
        value: 'promotional_letter',
        label: 'Promotional Letter',
        description: 'Send a campaign-ready offer to warm leads.',
        tone: 'purple',
        icon: Megaphone,
    },
    {
        value: 'invoice',
        label: 'Invoice',
        description: 'Create a billable document with line items.',
        tone: 'success',
        icon: Table2,
    },
]

const offeringPdfStarterIds = new Set<OfferingPdfTemplateId>([
    'starter-offer-consultative',
    'starter-offer-executive',
    'starter-offer-implementation',
])

const invoicePdfStarterIds = new Set<InvoicePdfTemplateId>([
    'starter-invoice-ledger',
    'starter-invoice-studio',
    'starter-invoice-bureau',
])

const promotionalPdfStarterIds = new Set<PromotionalPdfTemplateId>([
    'starter-promo-seasonal',
    'starter-promo-winback',
    'starter-promo-partner',
])

function getTypeOption(type: StarterDocumentTemplateType) {
    return typeOptions.find((option) => option.value === type) ?? typeOptions[0]
}

function getOfferingPreviewTemplateId(presetId: string): OfferingPdfTemplateId {
    if (offeringPdfStarterIds.has(presetId as OfferingPdfTemplateId)) {
        return presetId as OfferingPdfTemplateId
    }

    return 'starter-offer-consultative'
}

function getInvoicePreviewTemplateId(presetId: string): InvoicePdfTemplateId {
    if (invoicePdfStarterIds.has(presetId as InvoicePdfTemplateId)) {
        return presetId as InvoicePdfTemplateId
    }

    return 'starter-invoice-ledger'
}

function getPromotionalPreviewTemplateId(presetId: string): PromotionalPdfTemplateId {
    if (promotionalPdfStarterIds.has(presetId as PromotionalPdfTemplateId)) {
        return presetId as PromotionalPdfTemplateId
    }

    return 'starter-promo-seasonal'
}

function SkeletonBlock({ className }: { className?: string }) {
    return <div className={cn('rounded-[3px] bg-[var(--border)]', className)} />
}

function SkeletonLine({ className }: { className?: string }) {
    return <SkeletonBlock className={cn('h-1.5', className)} />
}

function LogoMark() {
    return (
        <div className="flex items-center gap-1.5">
            <SkeletonBlock className="size-7 rounded-[4px] bg-[var(--border-strong)]" />
            <div className="space-y-1.5">
                <SkeletonLine className="w-20 bg-[var(--border-strong)]" />
                <SkeletonLine className="w-14" />
            </div>
        </div>
    )
}

function MetadataGrid({ columns = 3, compact = false }: { columns?: 2 | 3; compact?: boolean }) {
    return (
        <div className={cn('grid gap-1.5', columns === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
            {Array.from({ length: columns * 2 }).map((_, index) => (
                <div
                    key={`meta:${index}`}
                    className={cn(
                        'min-w-0 space-y-1 rounded-[3px] border border-[var(--border)]',
                        compact ? 'p-1.5' : 'p-2',
                    )}
                >
                    <SkeletonLine className="w-7" />
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                </div>
            ))}
        </div>
    )
}

function DocumentHeader({ stacked = false }: { stacked?: boolean }) {
    return (
        <header
            className={cn(
                'border-b border-[var(--border)] pb-3',
                stacked ? 'space-y-3' : 'flex items-start justify-between gap-5',
            )}
        >
            <LogoMark />
            <div className={cn(stacked ? 'w-full' : 'w-[48%]')}>
                <MetadataGrid compact />
            </div>
        </header>
    )
}

function TitleStack({
    align = 'left',
    compact = false,
}: {
    align?: 'left' | 'right'
    compact?: boolean
}) {
    return (
        <div className={cn('space-y-2', align === 'right' && 'ml-auto text-right')}>
            <SkeletonLine
                className={cn('w-24 bg-[var(--accent-soft)]', align === 'right' && 'ml-auto')}
            />
            <SkeletonBlock
                className={cn(
                    'h-5 bg-[var(--border-strong)]',
                    compact ? 'w-48' : 'w-64 max-w-full',
                    align === 'right' && 'ml-auto',
                )}
            />
            <SkeletonBlock
                className={cn(
                    'h-5 bg-[var(--border-strong)]',
                    compact ? 'w-36' : 'w-52',
                    align === 'right' && 'ml-auto',
                )}
            />
        </div>
    )
}

function ParagraphBars({
    lines = 3,
    width = 'full',
}: {
    lines?: 2 | 3 | 4
    width?: 'full' | 'wide' | 'narrow'
}) {
    const widths =
        width === 'narrow'
            ? ['w-3/4', 'w-2/3', 'w-1/2', 'w-7/12']
            : width === 'wide'
              ? ['w-full', 'w-11/12', 'w-5/6', 'w-3/4']
              : ['w-full', 'w-4/5', 'w-11/12', 'w-2/3']

    return (
        <div className="space-y-1.5">
            {Array.from({ length: lines }).map((_, index) => (
                <SkeletonLine key={`paragraph:${index}`} className={widths[index]} />
            ))}
        </div>
    )
}

function SectionHeader({ narrow = false }: { narrow?: boolean }) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-2">
            <SkeletonLine
                className={
                    narrow ? 'w-24 bg-[var(--border-strong)]' : 'w-36 bg-[var(--border-strong)]'
                }
            />
            <SkeletonLine className="w-12" />
        </div>
    )
}

function TableSkeleton({
    rows = 3,
    columns = 'wide',
}: {
    rows?: 2 | 3 | 4
    columns?: 'compact' | 'wide'
}) {
    const grid =
        columns === 'compact'
            ? 'grid-cols-[minmax(0,1.4fr)_minmax(0,0.7fr)_minmax(0,0.45fr)_minmax(0,0.8fr)]'
            : 'grid-cols-[minmax(0,1.35fr)_minmax(0,1.25fr)_minmax(0,0.75fr)_minmax(0,0.45fr)_minmax(0,0.8fr)]'

    return (
        <div className="overflow-hidden rounded-[4px] border border-[var(--border-strong)]">
            <div className={cn('grid gap-px bg-[var(--border)]', grid)}>
                {Array.from({ length: columns === 'compact' ? 4 : 5 }).map((_, index) => (
                    <div
                        key={`table-head:${index}`}
                        className="min-w-0 bg-[var(--surface-raised)] px-1.5 py-2"
                    >
                        <SkeletonLine className="w-3/4 bg-[var(--border-strong)]" />
                    </div>
                ))}
            </div>
            {Array.from({ length: rows }).map((_, rowIndex) => (
                <div
                    key={`table-row:${rowIndex}`}
                    className={cn(
                        'grid gap-px border-t border-[var(--border)] bg-[var(--border)]',
                        grid,
                    )}
                >
                    {Array.from({ length: columns === 'compact' ? 4 : 5 }).map((_, cellIndex) => (
                        <div
                            key={`table-cell:${rowIndex}:${cellIndex}`}
                            className="min-w-0 bg-[var(--surface)] px-1.5 py-2.5"
                        >
                            <SkeletonLine
                                className={
                                    cellIndex === 0 ? 'w-11/12 bg-[var(--border-strong)]' : 'w-2/3'
                                }
                            />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    )
}

function SummaryStrip({ emphasis = 'left' }: { emphasis?: 'left' | 'right' | 'balanced' }) {
    return (
        <div
            className={cn(
                'grid gap-2 rounded-[5px] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-2.5',
                emphasis === 'balanced' ? 'grid-cols-3' : 'grid-cols-[1fr_1.25fr]',
            )}
        >
            <div
                className={cn(
                    'space-y-2 rounded-[4px] bg-[var(--surface)] p-2.5',
                    emphasis === 'right' && 'order-2',
                )}
            >
                <SkeletonLine className="w-16" />
                <SkeletonBlock className="h-5 w-24 bg-[var(--border-strong)]" />
            </div>
            <div
                className={cn(
                    'grid gap-2',
                    emphasis === 'balanced' ? 'col-span-2 grid-cols-2' : 'grid-cols-2',
                )}
            >
                <div className="space-y-2 rounded-[4px] border border-[var(--border)] p-2">
                    <SkeletonLine className="w-12" />
                    <SkeletonLine className="w-20 bg-[var(--border-strong)]" />
                </div>
                <div className="space-y-2 rounded-[4px] border border-[var(--border)] p-2">
                    <SkeletonLine className="w-14" />
                    <SkeletonLine className="w-16 bg-[var(--border-strong)]" />
                </div>
            </div>
        </div>
    )
}

function TotalBlock({ className, inset = false }: { className?: string; inset?: boolean }) {
    return (
        <div
            className={cn(
                'space-y-2 overflow-hidden rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-2.5',
                inset && 'mr-2',
                className,
            )}
        >
            {[0, 1, 2].map((index) => (
                <div key={`total:${index}`} className="flex items-center justify-between gap-4">
                    <SkeletonLine className="w-[42%] max-w-16" />
                    <SkeletonLine
                        className={cn(
                            'w-[48%] max-w-20',
                            index === 2 && 'h-2 bg-[var(--border-strong)]',
                        )}
                    />
                </div>
            ))}
        </div>
    )
}

function SignatureBlock({ align = 'right' }: { align?: 'left' | 'right' }) {
    return (
        <div className={cn('space-y-2', align === 'right' ? 'ml-auto w-36' : 'w-36')}>
            <div className="h-8 border-b border-[var(--border-strong)]" />
            <SkeletonLine className="w-28 bg-[var(--border-strong)]" />
            <SkeletonLine className="w-20" />
        </div>
    )
}

function ApprovalBlock({ split = true }: { split?: boolean }) {
    return (
        <section
            className={cn(
                'rounded-[5px] border border-[var(--border)] bg-[var(--surface-raised)] p-3',
                split && 'grid grid-cols-[1fr_auto] gap-4',
            )}
        >
            <ParagraphBars lines={2} width="wide" />
            <SignatureBlock />
        </section>
    )
}

function FooterSkeleton() {
    return (
        <footer className="mt-auto flex items-center justify-between gap-4 border-t border-[var(--border)] pt-2">
            <SkeletonLine className="w-32" />
            <SkeletonLine className="w-20" />
        </footer>
    )
}

function ProductCardSkeleton() {
    return (
        <article className="space-y-2 rounded-[5px] border border-[var(--border)] p-2.5">
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                    <SkeletonLine className="w-32 bg-[var(--border-strong)]" />
                    <SkeletonLine className="w-20" />
                </div>
                <SkeletonLine className="w-16 bg-[var(--border-strong)]" />
            </div>
            <ParagraphBars lines={2} width="wide" />
        </article>
    )
}

function DeliveryRowsSkeleton() {
    return (
        <div className="space-y-2">
            {[0, 1, 2].map((index) => (
                <div
                    key={`delivery:${index}`}
                    className="grid grid-cols-[0.35fr_1fr] gap-3 rounded-[4px] border border-[var(--border)] p-2.5"
                >
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                    <ParagraphBars lines={2} width="wide" />
                </div>
            ))}
        </div>
    )
}

function StudioItemsSkeleton() {
    return (
        <div className="space-y-2">
            {[0, 1, 2].map((index) => (
                <div
                    key={`studio-item:${index}`}
                    className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.35fr)_minmax(0,0.6fr)_minmax(0,0.6fr)] gap-2 border-b border-[var(--border)] pb-2.5"
                >
                    <div className="min-w-0">
                        <ParagraphBars lines={2} width="wide" />
                    </div>
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                </div>
            ))}
        </div>
    )
}

function A4PaperFrame({ children, rail }: { children: ReactNode; rail?: ReactNode }) {
    return (
        <div className="mx-auto aspect-[210/297] w-full max-w-[430px] overflow-hidden rounded-sm bg-[var(--surface)] shadow-[0_20px_60px_rgba(0,0,0,0.28)] ring-1 ring-[var(--border-strong)]">
            {rail ? (
                <div className="grid h-full grid-cols-[minmax(0,0.28fr)_minmax(0,1fr)]">
                    {rail}
                    <div className="flex min-w-0 flex-col gap-3 py-5 pl-5 pr-7">{children}</div>
                </div>
            ) : (
                <div className="flex h-full min-w-0 flex-col gap-3 p-6">{children}</div>
            )}
        </div>
    )
}

function SideRailSkeleton() {
    return (
        <aside className="flex h-full flex-col gap-4 bg-[var(--surface-raised)] p-4">
            <LogoMark />
            <div className="space-y-2">
                <SkeletonBlock className="h-7 w-full bg-[var(--border-strong)]" />
                <SkeletonLine className="w-20" />
            </div>
            <div className="space-y-2 rounded-[4px] bg-[var(--surface)] p-2">
                <SkeletonLine className="w-14" />
                <SkeletonBlock className="h-6 w-full bg-[var(--border-strong)]" />
                <ParagraphBars lines={2} width="narrow" />
            </div>
            <div className="space-y-2">
                <SkeletonLine className="w-12" />
                <SkeletonLine className="w-20 bg-[var(--border-strong)]" />
            </div>
            <div className="mt-auto h-10 rounded-[4px] border border-[var(--border-strong)]" />
        </aside>
    )
}

function OfferingSkeleton({ templateId }: { templateId: OfferingPdfTemplateId }) {
    if (templateId === 'starter-offer-consultative') {
        return (
            <A4PaperFrame>
                <DocumentHeader />
                <TitleStack />
                <SummaryStrip emphasis="balanced" />
                <ParagraphBars lines={3} width="wide" />
                <section className="space-y-2">
                    <SectionHeader narrow />
                    <div className="rounded-[5px] border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                        <ParagraphBars lines={3} width="wide" />
                    </div>
                </section>
                <div className="grid gap-2">
                    <ProductCardSkeleton />
                    <ProductCardSkeleton />
                </div>
                <section className="space-y-2">
                    <SectionHeader />
                    <TableSkeleton rows={2} columns="compact" />
                </section>
                <ApprovalBlock />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    if (templateId === 'starter-offer-implementation') {
        return (
            <A4PaperFrame>
                <DocumentHeader />
                <TitleStack />
                <ParagraphBars lines={3} width="wide" />
                <section className="space-y-2">
                    <SectionHeader />
                    <DeliveryRowsSkeleton />
                </section>
                <section className="space-y-2">
                    <SectionHeader narrow />
                    <TableSkeleton rows={3} />
                </section>
                <section className="space-y-2 rounded-[5px] border border-[var(--border)] p-3">
                    <SkeletonLine className="w-40 bg-[var(--border-strong)]" />
                    <ParagraphBars lines={3} width="wide" />
                </section>
                <ApprovalBlock />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    return (
        <A4PaperFrame>
            <DocumentHeader />
            <TitleStack />
            <SummaryStrip />
            <ParagraphBars lines={3} width="wide" />
            <section className="space-y-2">
                <SectionHeader />
                <TableSkeleton rows={3} />
            </section>
            <section className="space-y-2 rounded-[5px] border border-[var(--border)] p-3">
                <SectionHeader narrow />
                <ParagraphBars lines={3} width="wide" />
            </section>
            <ApprovalBlock />
            <FooterSkeleton />
        </A4PaperFrame>
    )
}

function InvoiceSkeleton({ templateId }: { templateId: InvoicePdfTemplateId }) {
    if (templateId === 'starter-invoice-studio') {
        return (
            <A4PaperFrame>
                <header className="flex items-center justify-between gap-4">
                    <LogoMark />
                    <SkeletonLine className="w-28 bg-[var(--border-strong)]" />
                </header>
                <section className="grid grid-cols-[1.25fr_0.75fr] gap-3 rounded-[6px] border border-[var(--border)] p-3">
                    <div className="space-y-3">
                        <TitleStack compact />
                        <ParagraphBars lines={3} width="wide" />
                    </div>
                    <TotalBlock inset />
                </section>
                <section className="grid grid-cols-[1fr_0.9fr] gap-3">
                    <div className="space-y-2 rounded-[5px] border border-[var(--border)] p-3">
                        <SkeletonLine className="w-24" />
                        <SkeletonLine className="w-36 bg-[var(--border-strong)]" />
                        <ParagraphBars lines={2} width="wide" />
                    </div>
                    <MetadataGrid columns={2} compact />
                </section>
                <section className="space-y-3">
                    <SectionHeader />
                    <StudioItemsSkeleton />
                </section>
                <section className="grid grid-cols-[1fr_0.75fr] gap-3">
                    <div className="rounded-[5px] border border-[var(--border)] p-3">
                        <ParagraphBars lines={4} width="wide" />
                    </div>
                    <TotalBlock />
                </section>
                <ApprovalBlock />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    if (templateId === 'starter-invoice-bureau') {
        return (
            <A4PaperFrame rail={<SideRailSkeleton />}>
                <MetadataGrid compact />
                <div className="flex items-start justify-between gap-3">
                    <TitleStack compact />
                    <SkeletonBlock className="h-5 w-20 rounded-[4px] bg-[var(--accent-soft)]" />
                </div>
                <section className="grid grid-cols-[0.28fr_1fr] gap-3 rounded-[5px] border border-[var(--border-strong)] p-3">
                    <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                    <ParagraphBars lines={3} width="wide" />
                </section>
                <ParagraphBars lines={3} width="wide" />
                <section className="space-y-2">
                    <SectionHeader />
                    <TableSkeleton rows={3} />
                </section>
                <section className="grid grid-cols-[1fr_0.75fr] gap-3">
                    <div className="rounded-[5px] border border-[var(--border)] p-3">
                        <ParagraphBars lines={4} width="wide" />
                    </div>
                    <TotalBlock />
                </section>
                <ApprovalBlock />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    return (
        <A4PaperFrame>
            <header className="grid grid-cols-[1fr_0.7fr] gap-5 border-b border-[var(--border)] pb-3">
                <div className="space-y-3">
                    <LogoMark />
                    <TitleStack compact />
                    <ParagraphBars lines={3} width="wide" />
                </div>
                <MetadataGrid compact />
            </header>
            <SummaryStrip emphasis="right" />
            <ParagraphBars lines={2} width="wide" />
            <section className="space-y-2">
                <SectionHeader />
                <TableSkeleton rows={3} />
                <div className="flex justify-end">
                    <TotalBlock className="w-48" />
                </div>
            </section>
            <section className="space-y-2 rounded-[5px] border border-[var(--border)] p-3">
                <SectionHeader narrow />
                <ParagraphBars lines={3} width="wide" />
            </section>
            <ApprovalBlock />
            <FooterSkeleton />
        </A4PaperFrame>
    )
}

function PromotionalSkeleton({ templateId }: { templateId: PromotionalPdfTemplateId }) {
    if (templateId === 'starter-promo-winback') {
        return (
            <A4PaperFrame>
                <DocumentHeader />
                <TitleStack />
                <ParagraphBars lines={3} width="wide" />
                <SummaryStrip emphasis="balanced" />
                <section className="space-y-2">
                    <SectionHeader />
                    <TableSkeleton rows={2} columns="compact" />
                </section>
                <ApprovalBlock split={false} />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    if (templateId === 'starter-promo-partner') {
        return (
            <A4PaperFrame>
                <DocumentHeader />
                <section className="grid grid-cols-[0.42fr_1fr] gap-3 rounded-[6px] bg-[var(--surface-raised)] p-3">
                    <div className="space-y-3 rounded-[5px] bg-[var(--surface)] p-3">
                        <SkeletonLine className="w-16" />
                        <SkeletonBlock className="h-10 w-full bg-[var(--border-strong)]" />
                    </div>
                    <div className="space-y-3">
                        <TitleStack compact />
                        <ParagraphBars lines={3} width="wide" />
                    </div>
                </section>
                <section className="grid grid-cols-2 gap-2">
                    <div className="rounded-[5px] border border-[var(--border)] p-3">
                        <ParagraphBars lines={3} width="wide" />
                    </div>
                    <div className="rounded-[5px] border border-[var(--border)] p-3">
                        <ParagraphBars lines={3} width="wide" />
                    </div>
                </section>
                <section className="space-y-2">
                    <SectionHeader />
                    <TableSkeleton rows={2} columns="compact" />
                </section>
                <ApprovalBlock />
                <FooterSkeleton />
            </A4PaperFrame>
        )
    }

    return (
        <A4PaperFrame>
            <DocumentHeader />
            <section className="grid grid-cols-[1fr_0.45fr] gap-3">
                <div className="space-y-3">
                    <TitleStack />
                    <ParagraphBars lines={3} width="wide" />
                </div>
                <div className="space-y-2 rounded-[5px] border border-[var(--border-strong)] bg-[var(--surface-raised)] p-3">
                    <SkeletonLine className="w-16" />
                    <SkeletonBlock className="h-14 w-full bg-[var(--border-strong)]" />
                </div>
            </section>
            <section className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((index) => (
                    <div
                        key={`benefit:${index}`}
                        className="space-y-2 rounded-[5px] border border-[var(--border)] p-2.5"
                    >
                        <SkeletonLine className="w-full bg-[var(--border-strong)]" />
                        <ParagraphBars lines={2} width="narrow" />
                    </div>
                ))}
            </section>
            <section className="space-y-2">
                <SectionHeader />
                <TableSkeleton rows={2} columns="compact" />
            </section>
            <section className="rounded-[5px] border border-[var(--border)] p-3">
                <ParagraphBars lines={3} width="wide" />
            </section>
            <ApprovalBlock />
            <FooterSkeleton />
        </A4PaperFrame>
    )
}

function TemplateSkeletonPreview({ preset }: { preset: StarterDocumentTemplatePreset }) {
    if (preset.documentType === 'invoice') {
        return <InvoiceSkeleton templateId={getInvoicePreviewTemplateId(preset.id)} />
    }

    if (preset.documentType === 'promotional_letter') {
        return <PromotionalSkeleton templateId={getPromotionalPreviewTemplateId(preset.id)} />
    }

    return <OfferingSkeleton templateId={getOfferingPreviewTemplateId(preset.id)} />
}

function PresetMiniature({ preset }: { preset: StarterDocumentTemplatePreset }) {
    return (
        <div className="h-36 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="mb-3 flex items-center justify-between">
                <div className="h-2.5 w-24 rounded bg-[var(--border-strong)]" />
                <div className="size-5 rounded border border-[var(--border)]" />
            </div>
            <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded bg-[var(--border)]" />
                <div className="h-1.5 w-4/5 rounded bg-[var(--border)]" />
                <div className="h-1.5 w-2/3 rounded bg-[var(--border)]" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-1">
                <div className="h-6 rounded bg-[var(--surface-raised)]" />
                <div className="h-6 rounded bg-[var(--surface-raised)]" />
                <div className="h-6 rounded bg-[var(--surface-raised)]" />
            </div>
            <p className="mt-3 truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                {preset.accent}
            </p>
        </div>
    )
}

function TypeSelector({
    selectedType,
    onSelect,
}: {
    selectedType: StarterDocumentTemplateType
    onSelect: (type: StarterDocumentTemplateType) => void
}) {
    return (
        <section className="space-y-3">
            <div className="flex items-center gap-1.5">
                <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    1. Choose document type
                </h2>
                <InfoHint
                    content="The gallery updates with starter layouts for the selected document."
                    label="Document type details"
                />
            </div>
            <div className="grid gap-2 md:grid-cols-3">
                {typeOptions.map((option) => {
                    const TypeIcon = option.icon
                    const isSelected = selectedType === option.value

                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                                actionLog()
                                onSelect(option.value)
                            }}
                            className={cn(
                                'group rounded-lg border bg-[var(--surface)] p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] active:translate-y-0',
                                isSelected
                                    ? 'border-[var(--accent-border)] ring-1 ring-[var(--accent-soft)]'
                                    : 'border-[var(--border)]',
                            )}
                            aria-pressed={isSelected}
                        >
                            <span className="mb-3 flex items-start justify-between gap-3">
                                <span className="flex size-9 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)]">
                                    <TypeIcon
                                        className="size-4 text-[var(--text-muted)]"
                                        strokeWidth={1.8}
                                    />
                                </span>
                                {isSelected ? (
                                    <span className="flex size-6 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
                                        <Check className="size-3.5" />
                                    </span>
                                ) : null}
                            </span>
                            <span className="block text-[13px] font-bold text-[var(--text)]">
                                {option.label}
                            </span>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}

function PresetGallery({
    presets,
    selectedPresetId,
    onSelect,
}: {
    presets: StarterDocumentTemplatePreset[]
    selectedPresetId: string
    onSelect: (presetId: string) => void
}) {
    return (
        <section className="space-y-3">
            <div className="flex items-end justify-between gap-3">
                <div className="flex items-center gap-1.5">
                    <h2 className="text-[13px] font-semibold text-[var(--text)]">
                        2. Pick a starter template
                    </h2>
                    <InfoHint
                        content={`This type has ${presets.length} starter layouts ready for preview.`}
                        label="Starter template details"
                    />
                </div>
                <Badge tone="muted">{presets.length} options</Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
                {presets.map((preset) => {
                    const isSelected = preset.id === selectedPresetId

                    return (
                        <Card
                            key={preset.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                                actionLog()
                                onSelect(preset.id)
                            }}
                            onKeyDown={(event) => {
                                if (event.key !== 'Enter' && event.key !== ' ') {
                                    return
                                }

                                event.preventDefault()
                                actionLog()
                                onSelect(preset.id)
                            }}
                            className={cn(
                                'grid cursor-pointer grid-rows-[auto_1fr] gap-3 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] active:translate-y-0',
                                isSelected &&
                                    'border-[var(--accent-border)] bg-[var(--surface-hover)] ring-1 ring-[var(--accent-soft)]',
                            )}
                            aria-pressed={isSelected}
                        >
                            <PresetMiniature preset={preset} />
                            <div className="flex min-h-0 flex-col">
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className="pl-2 text-[13px] font-bold text-[var(--text)]">
                                        {preset.name}
                                    </h3>
                                    {isSelected ? (
                                        <Check className="size-4 shrink-0 text-[var(--accent)]" />
                                    ) : null}
                                </div>
                            </div>
                        </Card>
                    )
                })}
            </div>
        </section>
    )
}

function MetadataForm({
    description,
    isDefault,
    name,
    onDescriptionChange,
    onIsDefaultChange,
    onNameChange,
}: {
    description: string
    isDefault: boolean
    name: string
    onDescriptionChange: (value: string) => void
    onIsDefaultChange: (value: boolean) => void
    onNameChange: (value: string) => void
}) {
    return (
        <section className="space-y-3">
            <div className="flex items-center gap-1.5">
                <h2 className="text-[13px] font-semibold text-[var(--text)]">
                    3. Add template metadata
                </h2>
                <InfoHint
                    content="Metadata is saved for the active company and used by the Telegram agent."
                    label="Template metadata details"
                />
            </div>
            <Card className="space-y-4 p-4">
                <Field>
                    <FieldLabel>
                        <label
                            className="text-[12px] font-semibold text-[var(--text)]"
                            htmlFor="template-name"
                        >
                            Template name
                        </label>
                    </FieldLabel>
                    <Input
                        id="template-name"
                        name="name"
                        value={name}
                        onChange={(event) => onNameChange(event.target.value)}
                        placeholder="Enterprise offer letter"
                    />
                </Field>
                <Field>
                    <FieldLabel>
                        <label
                            className="text-[12px] font-semibold text-[var(--text)]"
                            htmlFor="template-description"
                        >
                            Description
                        </label>
                    </FieldLabel>
                    <Textarea
                        id="template-description"
                        name="description"
                        value={description}
                        onChange={(event) => onDescriptionChange(event.target.value)}
                        placeholder="Describe when the team should use this template..."
                        className="min-h-20"
                    />
                </Field>
                <div className="flex items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-3">
                    <div className="flex items-center gap-1.5">
                        <p className="text-[12px] font-semibold text-[var(--text)]">
                            Default template
                        </p>
                        <InfoHint
                            content="Use this as the first choice for the selected document type."
                            label="Default template details"
                        />
                    </div>
                    <Switch
                        checked={isDefault}
                        onCheckedChange={onIsDefaultChange}
                        aria-label="Set as default template"
                    />
                </div>
            </Card>
        </section>
    )
}

function PreviewPanel({
    metadata,
    preset,
    onPreviewPdf,
    previewButtonDisabled,
}: {
    metadata: {
        description: string
        isDefault: boolean
        name: string
    }
    preset: StarterDocumentTemplatePreset
    onPreviewPdf: () => void
    previewButtonDisabled: boolean
}) {
    const typeOption = getTypeOption(preset.documentType)
    const TypeIcon = typeOption.icon

    return (
        <aside className="min-h-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:overflow-auto">
            <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                        Live preview
                    </p>
                    <h2 className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                        {metadata.name || preset.name}
                    </h2>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)]">
                    <TypeIcon className="size-4 text-[var(--text-muted)]" strokeWidth={1.8} />
                </span>
            </div>
            <div className="mb-4 flex justify-end">
                <Button
                    type="button"
                    variant="outline"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => {
                        actionLog()
                        onPreviewPdf()
                    }}
                    disabled={previewButtonDisabled}
                >
                    Preview PDF
                </Button>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
                <Badge tone={typeOption.tone}>{typeOption.label}</Badge>
                <Badge tone="muted">{preset.name}</Badge>
                {metadata.isDefault ? (
                    <Badge tone="success" className="gap-1">
                        <Star className="size-3" />
                        Default
                    </Badge>
                ) : null}
            </div>
            <div className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                <dl className="grid gap-3 text-[12px]">
                    <div>
                        <dt className="font-semibold text-[var(--text-subtle)]">Description</dt>
                        <dd className="mt-1 leading-5 text-[var(--text-muted)]">
                            {metadata.description || preset.templateJson.description}
                        </dd>
                    </div>
                </dl>
            </div>
            <div className="overflow-hidden rounded-lg bg-[var(--app-bg)] p-4">
                <div aria-hidden="true">
                    <TemplateSkeletonPreview preset={preset} />
                </div>
            </div>
        </aside>
    )
}

const initialTemplateMutationState: TemplateMutationState = {
    status: 'idle',
    message: '',
}

export function TemplateCreateFlow({
    mode,
    organizationId,
    starters,
    template,
}: {
    mode: 'create' | 'edit'
    organizationId: string
    starters: StarterDocumentTemplatePreset[]
    template?: DocumentTemplateView
}) {
    const router = useRouter()
    const { pushToast } = useToast()
    const initialType = template?.documentType ?? 'offering_letter'
    const initialStarterId =
        template?.starterTemplateId ??
        starters.find((starter) => starter.documentType === initialType)?.id ??
        starters[0]?.id ??
        ''
    const [selectedType, setSelectedType] = useState<StarterDocumentTemplateType>(initialType)
    const presets = useMemo(
        () => starters.filter((starter) => starter.documentType === selectedType),
        [selectedType, starters],
    )
    const [selectedPresetId, setSelectedPresetId] = useState(initialStarterId)
    const selectedPreset =
        presets.find((preset) => preset.id === selectedPresetId) ?? presets[0] ?? starters[0]
    const [name, setName] = useState(template?.name ?? 'New Document Template')
    const [description, setDescription] = useState(template?.description ?? '')
    const [isDefault, setIsDefault] = useState(template?.isDefault ?? false)
    const saveMutation = mode === 'create' ? createDocumentTemplate : updateDocumentTemplate
    const [saveState, saveAction, isSaving] = useActionState(
        saveMutation,
        initialTemplateMutationState,
    )
    const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false)
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState('')
    const [pdfPreviewStatus, setPdfPreviewStatus] = useState<
        'idle' | 'loading' | 'success' | 'error'
    >('idle')
    const [pdfPreviewError, setPdfPreviewError] = useState('')

    const sharedOfferPreviewData: OfferingData = {
        customer: {
            name: 'Bapak Andi Saputra',
            company: 'PT Nusantara Retail Sejahtera',
        },
        meta: {
            offerId: 'OFF-PREVIEW-001',
            date: '2026-05-02',
            validUntil: '2026-05-16',
        },
        items: [
            {
                id: 'MG300-ACCESS',
                name: 'Paket Akses Pintu Solution MG300',
                description:
                    'Paket akses pintu untuk kebutuhan kontrol masuk harian dengan setup yang sederhana.',
                specs: ['Standalone tanpa komputer', 'Mendukung kartu dan PIN'],
                quantity: 2,
                unitPrice: 1850000,
                imageUrl: '',
            },
            {
                id: 'INSTALL-DOOR',
                name: 'Instalasi Akses Pintu + Pelatihan Penggunaan',
                description:
                    'Paket instalasi on-site yang mencakup pemasangan perangkat dan sesi pelatihan singkat.',
                specs: ['Termasuk transport dan akomodasi', 'Pelatihan penggunaan untuk operator'],
                quantity: 1,
                unitPrice: 675000,
                imageUrl: '',
            },
        ],
        totalAmount: 4375000,
        notes: 'Harga berlaku sampai 16 Mei 2026\nTidak termasuk pekerjaan sipil\nGaransi 1 Tahun untuk perangkat utama\nHarga belum termasuk PPN',
        agentName: 'Zenith Technology',
        templateId: getOfferingPreviewTemplateId(selectedPreset.id),
    }
    const promotionalPreviewData: PromotionalData = {
        ...sharedOfferPreviewData,
        leadSource: 'Referral partner retail',
        templateId: getPromotionalPreviewTemplateId(selectedPreset.id),
    }
    const invoicePreviewData: InvoiceData = {
        seller: {
            name: 'Zenith Technology',
            address: 'Jl. Sudirman No. 88, Jakarta',
            email: 'billing@zenith.example',
            phone: '+62 21 5550 8842',
        },
        billTo: {
            name: 'Bapak Andi Saputra',
            company: 'PT Nusantara Retail Sejahtera',
            address: 'Jl. Melati Raya No. 12, Jakarta Selatan',
            email: 'finance@nusantara.example',
            taxId: '09.123.456.7-012.000',
        },
        meta: {
            invoiceNumber: 'INV-202605-001',
            date: '2026-05-02',
            dueDate: '2026-05-16',
        },
        items: [
            {
                id: 'MG300-ACCESS',
                name: 'Paket Akses Pintu Solution MG300',
                description: 'Perangkat dan konfigurasi awal untuk kontrol akses pintu kantor.',
                quantity: 2,
                unitPrice: 1850000,
            },
            {
                id: 'INSTALL-DOOR',
                name: 'Instalasi Akses Pintu',
                description: 'Pemasangan on-site, pengujian perangkat, dan pelatihan penggunaan.',
                quantity: 1,
                unitPrice: 675000,
            },
        ],
        subtotalAmount: 4375000,
        taxLabel: 'PPN 11%',
        taxAmount: 481250,
        feeLabel: 'Biaya administrasi',
        feeAmount: 0,
        totalAmount: 4856250,
        paymentNotes:
            'Pembayaran dilakukan melalui transfer bank ke rekening perusahaan.\nCantumkan nomor invoice pada berita transfer.\nKonfirmasi pembayaran dikirim ke billing@zenith.example.',
        agentName: 'Zenith Technology',
        templateId: getInvoicePreviewTemplateId(selectedPreset.id),
    }

    function handleTypeSelect(type: StarterDocumentTemplateType) {
        setSelectedType(type)
        setSelectedPresetId(starters.find((starter) => starter.documentType === type)?.id ?? '')
    }

    useEffect(() => {
        if (saveState.status === 'idle') {
            return
        }

        if (saveState.status === 'error') {
            pushToast({ title: 'Template not saved', description: saveState.message })
            return
        }

        if (mode === 'create' && saveState.templateId) {
            pushToast({ title: saveState.message, description: name })
            router.replace('/templates')
            return
        }

        pushToast({ title: saveState.message, description: name })
        router.refresh()
    }, [mode, name, pushToast, router, saveState])

    async function handlePreviewPdf() {
        setPdfPreviewOpen(true)
        setPdfPreviewStatus('loading')
        setPdfPreviewError('')

        if (pdfPreviewUrl) {
            URL.revokeObjectURL(pdfPreviewUrl)
            setPdfPreviewUrl('')
        }

        try {
            const isInvoicePreview = selectedPreset.documentType === 'invoice'
            const isPromotionalPreview = selectedPreset.documentType === 'promotional_letter'
            const previewEndpoint = isInvoicePreview
                ? '/api/invoice-pdf'
                : isPromotionalPreview
                  ? '/api/promotional-pdf'
                  : '/api/offering-pdf'
            const previewData = isInvoicePreview
                ? invoicePreviewData
                : isPromotionalPreview
                  ? promotionalPreviewData
                  : sharedOfferPreviewData

            const response = await fetch(previewEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(previewData),
            })

            if (!response.ok) {
                throw new Error('PDF preview could not be generated.')
            }

            const pdfBlob = await response.blob()
            const nextPreviewUrl = URL.createObjectURL(pdfBlob)

            setPdfPreviewUrl(nextPreviewUrl)
            setPdfPreviewStatus('success')
        } catch (error) {
            setPdfPreviewStatus('error')
            setPdfPreviewError(
                error instanceof Error ? error.message : 'PDF preview could not be generated.',
            )
        }
    }

    function handlePdfPreviewOpenChange(nextOpen: boolean) {
        setPdfPreviewOpen(nextOpen)

        if (!nextOpen && pdfPreviewUrl) {
            URL.revokeObjectURL(pdfPreviewUrl)
            setPdfPreviewUrl('')
            setPdfPreviewStatus('idle')
            setPdfPreviewError('')
        }
    }

    return (
        <main className="h-full overflow-auto bg-[var(--app-bg)] px-4 py-5 md:px-7 md:py-6">
            <div className="mx-auto max-w-[1480px]">
                <form action={saveAction} data-organization-id={organizationId}>
                    <input type="hidden" name="documentType" value={selectedType} />
                    <input type="hidden" name="starterTemplateId" value={selectedPreset.id} />
                    <input type="hidden" name="isDefault" value={isDefault ? 'true' : 'false'} />
                    {template ? (
                        <input type="hidden" name="templateId" value={template.id} />
                    ) : null}
                    <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
                        <div>
                            <Button asChild variant="ghost" className="mb-3 h-8 px-2">
                                <Link href="/templates" onClick={actionLog}>
                                    <ArrowLeft className="size-4" />
                                    Back
                                </Link>
                            </Button>
                            <h1 className="text-[18px] font-semibold text-[var(--text)]">
                                {mode === 'create' ? 'Create PDF template' : 'Edit PDF template'}
                            </h1>
                            <div className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)]">
                                <span>Template setup</span>
                                <InfoHint
                                    content="Choose the document type, starter layout, and metadata for the template library."
                                    label="Template setup details"
                                />
                            </div>
                        </div>
                        <Button
                            type="submit"
                            loading={isSaving}
                            className="w-full sm:w-auto"
                            onClick={actionLog}
                        >
                            {!isSaving ? <Save className="size-3.5" /> : null}
                            {mode === 'create' ? 'Save Template' : 'Save Changes'}
                        </Button>
                    </div>

                    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.62fr)]">
                        <div className="space-y-5">
                            <TypeSelector selectedType={selectedType} onSelect={handleTypeSelect} />
                            <PresetGallery
                                presets={presets}
                                selectedPresetId={selectedPreset.id}
                                onSelect={setSelectedPresetId}
                            />
                            <MetadataForm
                                description={description}
                                isDefault={isDefault}
                                name={name}
                                onDescriptionChange={setDescription}
                                onIsDefaultChange={setIsDefault}
                                onNameChange={setName}
                            />
                        </div>
                        <PreviewPanel
                            preset={selectedPreset}
                            metadata={{ description, isDefault, name }}
                            onPreviewPdf={handlePreviewPdf}
                            previewButtonDisabled={pdfPreviewStatus === 'loading'}
                        />
                    </div>
                </form>
            </div>

            <Sheet open={pdfPreviewOpen} onOpenChange={handlePdfPreviewOpenChange}>
                <SheetContent className="w-[min(92vw,780px)] gap-0 p-0 sm:max-w-[780px]">
                    <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
                        <SheetHeader className="pr-8">
                            <SheetTitle>PDF Preview</SheetTitle>
                        </SheetHeader>
                    </div>

                    <div className="min-h-0 flex-1 bg-[var(--surface)] p-4">
                        {pdfPreviewStatus === 'loading' ? (
                            <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] text-center">
                                <p className="text-[12px] text-[var(--text-muted)]">
                                    Generating PDF preview...
                                </p>
                            </div>
                        ) : null}

                        {pdfPreviewStatus === 'error' ? (
                            <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-center">
                                <div>
                                    <FileText className="mx-auto mb-3 size-6 text-[var(--error)]" />
                                    <p className="text-xs font-semibold text-[var(--text)]">
                                        Unable to generate preview
                                    </p>
                                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                                        {pdfPreviewError}
                                    </p>
                                </div>
                            </div>
                        ) : null}

                        {pdfPreviewStatus === 'success' && pdfPreviewUrl ? (
                            <iframe
                                title="PDF preview"
                                src={pdfPreviewUrl}
                                className="h-full min-h-[calc(100vh-104px)] w-full rounded-md border border-[var(--border)] bg-white"
                            />
                        ) : null}
                    </div>
                </SheetContent>
            </Sheet>
        </main>
    )
}
