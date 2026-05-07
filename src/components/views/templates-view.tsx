'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    AlignLeft,
    ArrowLeft,
    Copy,
    CopyPlus,
    Eye,
    FileText,
    Grid3X3,
    LoaderCircle,
    Megaphone,
    MoreHorizontal,
    PenLine,
    Plus,
    Save,
    Search,
    Star,
    Table2,
    Trash2,
    Type,
} from 'lucide-react'
import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
    deleteDocumentTemplateForm,
    duplicateDocumentTemplateForm,
    setDefaultDocumentTemplateForm,
} from '@/app/(dashboard)/templates/actions'
import type {
    DocumentTemplateView,
    DocumentTemplateType as PersistedDocumentTemplateType,
} from '@/lib/document-templates'
import { useToast } from '@/components/ui/toast-provider'
import type {
    DocumentTemplateElement,
    DocumentTemplateType,
    MockDocumentTemplate,
    Tone,
} from '@/lib/mock-data'
import type { StarterDocumentTemplatePreset } from '@/lib/template-starters'
import type { InvoiceData, InvoicePdfTemplateId } from '@/lib/pdf/invoice'
import type { OfferingData, OfferingPdfTemplateId } from '@/lib/pdf/offering'
import type { PromotionalData, PromotionalPdfTemplateId } from '@/lib/pdf/promotional'
import { actionLog, cn } from '@/lib/utils'

type TemplatesViewProps =
    | {
        mode: 'library'
        starters: StarterDocumentTemplatePreset[]
        templates: DocumentTemplateView[]
      }
    | {
        mode: 'editor'
        templates: MockDocumentTemplate[]
        templateId: string
      }

type TemplateTypeOption = {
    value: DocumentTemplateType | 'all'
    label: string
    tone: Tone
    icon: ComponentType<{ className?: string; strokeWidth?: number }>
}

const templateTypeOptions: TemplateTypeOption[] = [
    { value: 'all', label: 'All Types', tone: 'muted', icon: FileText },
    { value: 'offering_letter', label: 'Offering Letter', tone: 'accent', icon: FileText },
    { value: 'invoice', label: 'Invoice', tone: 'success', icon: Table2 },
    { value: 'promotional_letter', label: 'Promotional Letter', tone: 'purple', icon: Megaphone },
    { value: 'custom', label: 'Custom', tone: 'blue', icon: PenLine },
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

const variableGroups: Array<{
    label: string
    variables: Array<{ name: string; token: string; tableOnly?: boolean }>
}> = [
    {
        label: 'Lead Info',
        variables: [
            { name: 'Lead name', token: 'lead_name' },
            { name: 'Lead phone', token: 'lead_phone' },
            { name: 'Lead email', token: 'lead_email' },
            { name: 'Lead source', token: 'lead_source' },
        ],
    },
    {
        label: 'Company Info',
        variables: [
            { name: 'Company name', token: 'company_name' },
            { name: 'Company address', token: 'company_address' },
            { name: 'Agent name', token: 'agent_name' },
            { name: 'Sender name', token: 'sender_name' },
        ],
    },
    {
        label: 'Offer Details',
        variables: [
            { name: 'Offer total', token: 'offer_total' },
            { name: 'Valid until', token: 'offer_valid_until' },
            { name: 'Invoice number', token: 'invoice_number' },
            { name: 'Offer Items Table', token: 'offer_items_table', tableOnly: true },
        ],
    },
    {
        label: 'Meta',
        variables: [
            { name: 'Today date', token: 'today_date' },
            { name: 'Next meeting', token: 'next_meeting_time' },
            { name: 'Document id', token: 'document_id' },
        ],
    },
]

const emptyTemplate: MockDocumentTemplate = {
    id: 'new',
    organizationId: 'mock-organization',
    documentType: 'custom',
    name: 'Untitled Template',
    templateJson: {
        description: '',
        elements: [
            { id: 'new-title', kind: 'heading', label: 'Title', content: 'New PDF Template' },
            {
                id: 'new-paragraph',
                kind: 'paragraph',
                label: 'Intro',
                content: 'Start with {{lead_name}} and add the PDF sections you need.',
            },
            { id: 'new-spacer', kind: 'spacer', label: 'Spacing', content: '' },
        ],
    },
    isDefault: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
}

function getTypeOption(type: DocumentTemplateType | 'all') {
    return templateTypeOptions.find((option) => option.value === type) ?? templateTypeOptions[0]
}

function getInitials(name: string) {
    const words = name.trim().split(/\s+/).filter(Boolean)

    if (words.length === 0) {
        return 'TP'
    }

    if (words.length === 1) {
        return words[0].slice(0, 2).toUpperCase()
    }

    return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

function getOfferingPreviewTemplateId(starterTemplateId: string): OfferingPdfTemplateId {
    if (offeringPdfStarterIds.has(starterTemplateId as OfferingPdfTemplateId)) {
        return starterTemplateId as OfferingPdfTemplateId
    }

    return 'starter-offer-consultative'
}

function getInvoicePreviewTemplateId(starterTemplateId: string): InvoicePdfTemplateId {
    if (invoicePdfStarterIds.has(starterTemplateId as InvoicePdfTemplateId)) {
        return starterTemplateId as InvoicePdfTemplateId
    }

    return 'starter-invoice-ledger'
}

function getPromotionalPreviewTemplateId(starterTemplateId: string): PromotionalPdfTemplateId {
    if (promotionalPdfStarterIds.has(starterTemplateId as PromotionalPdfTemplateId)) {
        return starterTemplateId as PromotionalPdfTemplateId
    }

    return 'starter-promo-seasonal'
}

function getTemplatePreviewRequest(template: DocumentTemplateView) {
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
                description: 'Paket akses pintu untuk kebutuhan kontrol masuk harian dengan setup yang sederhana.',
                specs: ['Standalone tanpa komputer', 'Mendukung kartu dan PIN'],
                quantity: 2,
                unitPrice: 1850000,
                imageUrl: '',
            },
            {
                id: 'INSTALL-DOOR',
                name: 'Instalasi Akses Pintu + Pelatihan Penggunaan',
                description: 'Paket instalasi on-site yang mencakup pemasangan perangkat dan sesi pelatihan singkat.',
                specs: ['Termasuk transport dan akomodasi', 'Pelatihan penggunaan untuk operator'],
                quantity: 1,
                unitPrice: 675000,
                imageUrl: '',
            },
        ],
        totalAmount: 4375000,
        notes: 'Harga berlaku sampai 16 Mei 2026\nTidak termasuk pekerjaan sipil\nGaransi 1 Tahun untuk perangkat utama\nHarga belum termasuk PPN',
        agentName: 'Zenith Technology',
        templateId: getOfferingPreviewTemplateId(template.starterTemplateId),
    }

    if (template.documentType === 'invoice') {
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
            templateId: getInvoicePreviewTemplateId(template.starterTemplateId),
        }

        return { endpoint: '/api/invoice-pdf', body: invoicePreviewData }
    }

    if (template.documentType === 'promotional_letter') {
        const promotionalPreviewData: PromotionalData = {
            ...sharedOfferPreviewData,
            leadSource: 'Referral partner retail',
            templateId: getPromotionalPreviewTemplateId(template.starterTemplateId),
        }

        return { endpoint: '/api/promotional-pdf', body: promotionalPreviewData }
    }

    return { endpoint: '/api/offering-pdf', body: sharedOfferPreviewData }
}

function formatRelativeDate(value: string) {
    const updatedAt = new Date(value).getTime()
    const diffMs = Date.now() - updatedAt
    const diffMinutes = Math.max(1, Math.round(diffMs / 60000))

    if (diffMinutes < 60) {
        return `${diffMinutes}m ago`
    }

    const diffHours = Math.round(diffMinutes / 60)

    if (diffHours < 24) {
        return `${diffHours}h ago`
    }

    const diffDays = Math.round(diffHours / 24)

    return diffDays === 1 ? 'Yesterday' : `${diffDays}d ago`
}

function TemplateTypeBadge({ type }: { type: DocumentTemplateType }) {
    const typeOption = getTypeOption(type)

    return <Badge tone={typeOption.tone}>{typeOption.label}</Badge>
}

function TemplateCard({
    isPreviewing,
    onPreview,
    template,
}: {
    isPreviewing: boolean
    onPreview: (template: DocumentTemplateView) => void
    template: DocumentTemplateView
}) {
    const router = useRouter()

    function handleOpen() {
        actionLog()
        router.push(`/templates/${template.id}`)
    }

    return (
        <Card
            role="button"
            tabIndex={0}
            onClick={handleOpen}
            onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') {
                    return
                }

                event.preventDefault()
                handleOpen()
            }}
            className="group grid min-h-[260px] w-full grid-rows-[1fr_auto] overflow-hidden p-0 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
        >
            <div className="flex min-h-[150px] items-center justify-center border-b border-[var(--border)] bg-[var(--surface-raised)] p-4">
                <div onClick={(event) => event.stopPropagation()}>
                    <Button
                        type="button"
                        variant="outline"
                        loading={isPreviewing}
                        icon={<Eye className="size-3.5" />}
                        onClick={() => onPreview(template)}
                        className="h-10 px-4"
                        aria-label={`Preview PDF for ${template.name}`}
                    >
                        Preview PDF
                    </Button>
                </div>
            </div>

            <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[12px] font-bold text-[var(--text)]">
                            {getInitials(template.name)}
                        </span>
                        <div className="min-w-0">
                            <h3 className="truncate text-xs font-bold text-[var(--text)]">
                                {template.name}
                            </h3>
                            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                                Updated {formatRelativeDate(template.updatedAt)}
                            </p>
                        </div>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label={`Open actions for ${template.name}`}
                                onClick={(event) => {
                                    event.stopPropagation()
                                }}
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                            <form action={duplicateDocumentTemplateForm}>
                                <input type="hidden" name="templateId" value={template.id} />
                                <DropdownMenuItem asChild>
                                    <button type="submit" className="flex w-full items-center gap-2">
                                        <CopyPlus className="size-4" />
                                        Duplicate
                                    </button>
                                </DropdownMenuItem>
                            </form>
                            <form action={setDefaultDocumentTemplateForm}>
                                <input type="hidden" name="templateId" value={template.id} />
                                <DropdownMenuItem asChild>
                                    <button type="submit" className="flex w-full items-center gap-2" disabled={template.isDefault}>
                                        <Star className="size-4" />
                                        Set as default
                                    </button>
                                </DropdownMenuItem>
                            </form>
                            <DropdownMenuSeparator />
                            <form action={deleteDocumentTemplateForm}>
                                <input type="hidden" name="templateId" value={template.id} />
                                <DropdownMenuItem variant="destructive" asChild>
                                    <button type="submit" className="flex w-full items-center gap-2">
                                        <Trash2 className="size-4" />
                                        Delete
                                    </button>
                                </DropdownMenuItem>
                            </form>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <TemplateTypeBadge type={template.documentType} />
                    {template.isDefault ? <Badge tone="success">Default</Badge> : null}
                </div>
            </div>
        </Card>
    )
}

export function TemplatesLibraryLoading() {
    return (
        <div className="h-full overflow-auto bg-[var(--app-bg)] px-7 py-6">
            <div className="mb-5">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="mt-2 h-4 w-72" />
            </div>
            <div className="mb-5 flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:flex-row md:items-center">
                <Skeleton className="h-10 min-w-64 flex-1" />
                <div className="flex flex-wrap gap-2">
                    {[0, 1, 2, 3].map((item) => (
                        <Skeleton key={item} className="h-9 w-28" />
                    ))}
                </div>
                <Skeleton className="h-9 w-32" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                    <Card key={item} className="min-h-[260px] overflow-hidden p-0">
                        <Skeleton className="h-[150px] rounded-none" />
                        <div className="p-4">
                            <div className="flex items-center gap-3">
                                <Skeleton className="size-9" />
                                <div className="min-w-0 flex-1">
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="mt-2 h-3 w-24" />
                                </div>
                            </div>
                            <div className="mt-4 flex gap-2">
                                <Skeleton className="h-6 w-28" />
                                <Skeleton className="h-6 w-16" />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    )
}

export function TemplatesEditorLoading() {
    return (
        <div className="flex h-full min-h-0 bg-[var(--app-bg)]">
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <aside className="max-h-[45vh] w-full shrink-0 overflow-auto border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:max-h-none lg:w-[320px] lg:border-b-0 lg:border-r">
                    <div className="mb-5 flex items-center gap-3">
                        <Skeleton className="size-8" />
                        <Skeleton className="h-10 flex-1" />
                    </div>
                    <Skeleton className="mb-3 h-10 w-full" />
                    <Skeleton className="mb-4 h-20 w-full" />
                    <div className="mb-6 grid grid-cols-2 gap-2">
                        <Skeleton className="h-9" />
                        <Skeleton className="h-9" />
                    </div>
                    {[0, 1, 2, 3].map((item) => (
                        <div key={item} className="mb-5">
                            <Skeleton className="h-4 w-24" />
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Skeleton className="h-8 w-24" />
                                <Skeleton className="h-8 w-28" />
                                <Skeleton className="h-8 w-20" />
                            </div>
                        </div>
                    ))}
                </aside>
                <main className="flex min-w-0 flex-1 items-center justify-center p-6">
                    <Skeleton className="aspect-[210/297] h-[min(78vh,760px)]" />
                </main>
            </div>
        </div>
    )
}

function EmptyTemplateState() {
    return (
        <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center">
            <div className="mb-5 flex size-20 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)]">
                <div className="h-12 w-9 rounded-sm border border-[var(--accent-border)] bg-[var(--surface)] p-1">
                    <div className="mb-1 h-1.5 rounded bg-[var(--accent)]" />
                    <div className="space-y-1">
                        <div className="h-1 rounded bg-[var(--border-strong)]" />
                        <div className="h-1 rounded bg-[var(--border-strong)]" />
                        <div className="h-1 w-3/4 rounded bg-[var(--border-strong)]" />
                    </div>
                </div>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text)]">No templates match</h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--text-muted)]">
                Adjust the search or create a new PDF template from a starter layout.
            </p>
            <Button asChild className="mt-5" icon={<Plus className="size-3.5" />}>
                <Link href="/templates/new">New Template</Link>
            </Button>
        </div>
    )
}

function TemplateLibrary({
    templates,
}: {
    templates: DocumentTemplateView[]
}) {
    const [previewTemplate, setPreviewTemplate] = useState<DocumentTemplateView | null>(null)
    const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false)
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState('')
    const [pdfPreviewStatus, setPdfPreviewStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
    const [pdfPreviewError, setPdfPreviewError] = useState('')
    const [query, setQuery] = useState('')
    const [selectedType, setSelectedType] = useState<PersistedDocumentTemplateType | 'all'>('all')
    const normalizedQuery = query.trim().toLowerCase()
    const visibleTemplates = useMemo(
        () =>
            templates.filter((template) => {
                const matchesType =
                    selectedType === 'all' || template.documentType === selectedType
                const matchesQuery =
                    normalizedQuery.length === 0 ||
                    template.name.toLowerCase().includes(normalizedQuery)

                return matchesType && matchesQuery
            }),
        [templates, normalizedQuery, selectedType],
    )

    useEffect(() => {
        if (!pdfPreviewUrl) {
            return
        }

        return () => {
            URL.revokeObjectURL(pdfPreviewUrl)
        }
    }, [pdfPreviewUrl])

    async function handlePreviewTemplate(template: DocumentTemplateView) {
        actionLog()
        setPreviewTemplate(template)
        setPdfPreviewOpen(true)
        setPdfPreviewStatus('loading')
        setPdfPreviewError('')
        setPdfPreviewUrl('')

        try {
            const previewRequest = getTemplatePreviewRequest(template)
            const response = await fetch(previewRequest.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(previewRequest.body),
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
            setPdfPreviewError(error instanceof Error ? error.message : 'PDF preview could not be generated.')
        }
    }

    function handlePdfPreviewOpenChange(nextOpen: boolean) {
        setPdfPreviewOpen(nextOpen)

        if (!nextOpen) {
            setPdfPreviewUrl('')
            setPdfPreviewStatus('idle')
            setPdfPreviewError('')
            setPreviewTemplate(null)
        }
    }

    return (
        <div className="h-full overflow-auto bg-[var(--app-bg)] px-7 py-6">
            <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
                <div>
                    <h2 className="text-[14px] font-semibold text-[var(--text)]">PDF Templates</h2>
                    <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                        Build reusable document layouts for offers, invoices, and promotions.
                    </p>
                </div>
                <Button asChild icon={<Plus className="size-3.5" />}>
                    <Link href="/templates/new" onClick={actionLog}>
                        New Template
                    </Link>
                </Button>
            </div>

            <div className="mb-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="relative min-w-0 flex-1">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
                            aria-hidden="true"
                        />
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search template name..."
                            className="pl-9"
                        />
                    </div>
                    <Tabs
                        value={selectedType}
                        onValueChange={(value) => setSelectedType(value as PersistedDocumentTemplateType | 'all')}
                        className="min-w-0"
                    >
                        <TabsList>
                            {templateTypeOptions.filter((option) => option.value !== 'custom').map((option) => (
                                <TabsTrigger key={option.value} value={option.value} className="px-3">
                                    {option.label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                </div>
            </div>

            {visibleTemplates.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {visibleTemplates.map((template) => (
                        <TemplateCard
                            key={template.id}
                            template={template}
                            isPreviewing={pdfPreviewStatus === 'loading' && previewTemplate?.id === template.id}
                            onPreview={handlePreviewTemplate}
                        />
                    ))}
                </div>
            ) : (
                <EmptyTemplateState />
            )}

            <Sheet open={pdfPreviewOpen} onOpenChange={handlePdfPreviewOpenChange}>
                <SheetContent className="w-[min(92vw,780px)] gap-0 p-0 sm:max-w-[780px]">
                    <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
                        <SheetHeader className="pr-8">
                            <SheetTitle>{previewTemplate?.name ?? 'PDF Preview'}</SheetTitle>
                            <SheetDescription>Generated with mock customer and product data.</SheetDescription>
                        </SheetHeader>
                    </div>

                    <div className="min-h-0 flex-1 bg-[var(--surface)] p-4">
                        {pdfPreviewStatus === 'loading' ? (
                            <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] text-center">
                                <p className="text-[12px] text-[var(--text-muted)]">Generating PDF preview...</p>
                            </div>
                        ) : null}

                        {pdfPreviewStatus === 'error' ? (
                            <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-center">
                                <div>
                                    <FileText className="mx-auto mb-3 size-6 text-[var(--error)]" />
                                    <p className="text-xs font-semibold text-[var(--text)]">Unable to generate preview</p>
                                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">{pdfPreviewError}</p>
                                </div>
                            </div>
                        ) : null}

                        {pdfPreviewStatus === 'success' && pdfPreviewUrl ? (
                            <iframe
                                title={`${previewTemplate?.name ?? 'PDF'} preview`}
                                src={pdfPreviewUrl}
                                className="h-full min-h-[calc(100vh-104px)] w-full rounded-md border border-[var(--border)] bg-white"
                            />
                        ) : null}
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    )
}

function VariableChip({ variable }: { variable: { name: string; token: string; tableOnly?: boolean } }) {
    const { pushToast } = useToast()

    async function copyVariable() {
        actionLog()
        const token = `{{${variable.token}}}`

        try {
            await navigator.clipboard.writeText(token)
        } catch {
            const textarea = document.createElement('textarea')
            textarea.value = token
            document.body.appendChild(textarea)
            textarea.select()
            document.execCommand('copy')
            textarea.remove()
        }

        pushToast({ title: 'Copied to clipboard', description: token })
    }

    return (
        <button
            type="button"
            onClick={copyVariable}
            className={cn(
                'inline-flex max-w-full items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1.5 text-left text-[12px] font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]',
                variable.tableOnly &&
                    'border-[rgba(96,165,250,0.22)] bg-[var(--blue-soft)] text-[var(--blue)]',
            )}
        >
            <Copy className="size-3.5 shrink-0" />
            <span className="truncate">{variable.name}</span>
            {variable.tableOnly ? (
                <span className="rounded-full bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-bold">
                    table only
                </span>
            ) : null}
        </button>
    )
}

function EditorSidebar({
    description,
    documentType,
    isDirty,
    name,
    onBack,
    onDescriptionChange,
    onDocumentTypeChange,
    onNameChange,
    onPreview,
    onSave,
    status,
}: {
    description: string
    documentType: DocumentTemplateType
    isDirty: boolean
    name: string
    onBack: () => void
    onDescriptionChange: (value: string) => void
    onDocumentTypeChange: (value: DocumentTemplateType) => void
    onNameChange: (value: string) => void
    onPreview: () => void
    onSave: () => void
    status: 'idle' | 'saving' | 'previewing'
}) {
    return (
        <aside className="max-h-[45vh] w-full shrink-0 overflow-auto border-b border-[var(--border)] bg-[var(--surface)] p-4 lg:max-h-none lg:w-[320px] lg:border-b-0 lg:border-r">
            <div className="mb-5 flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onBack}
                    aria-label="Back to templates"
                    className="size-8"
                >
                    <ArrowLeft className="size-4" />
                </Button>
                <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                        Template
                    </p>
                    <p className="truncate text-[12px] text-[var(--text-muted)]">
                        {isDirty ? 'Unsaved changes' : 'UI-only mock editor'}
                    </p>
                </div>
                {isDirty ? <Badge tone="warn">Unsaved</Badge> : null}
            </div>

            <div className="space-y-3 border-b border-[var(--border)] pb-5">
                <Input
                    value={name}
                    onChange={(event) => onNameChange(event.target.value)}
                    aria-label="Template name"
                    className="h-10 font-semibold"
                />
                <Select
                    value={documentType}
                    onValueChange={(value) => onDocumentTypeChange(value as DocumentTemplateType)}
                >
                    <SelectTrigger aria-label="Document type" className="h-10 text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {templateTypeOptions
                            .filter((option) => option.value !== 'all')
                            .map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                    </SelectContent>
                </Select>
                <Textarea
                    value={description}
                    onChange={(event) => onDescriptionChange(event.target.value)}
                    placeholder="Optional template description..."
                    aria-label="Template description"
                    className="min-h-20 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                    <Button
                        variant="outline"
                        onClick={onPreview}
                        disabled={status !== 'idle'}
                        className="w-full"
                    >
                        {status === 'previewing' ? (
                            <LoaderCircle className="size-3.5 animate-spin" />
                        ) : (
                            <Eye className="size-3.5" />
                        )}
                        Preview PDF
                    </Button>
                    <Button onClick={onSave} disabled={status !== 'idle'} className="w-full">
                        {status === 'saving' ? (
                            <LoaderCircle className="size-3.5 animate-spin" />
                        ) : (
                            <Save className="size-3.5" />
                        )}
                        Save
                    </Button>
                </div>
            </div>

            <div className="mb-5 mt-5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                    Variables
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">
                    Click a chip to copy its placeholder.
                </p>
            </div>
            <div className="space-y-5">
                {variableGroups.map((group) => (
                    <section key={group.label}>
                        <h3 className="mb-2 text-xs font-bold text-[var(--text)]">{group.label}</h3>
                        <div className="flex flex-wrap gap-2">
                            {group.variables.map((variable) => (
                                <VariableChip key={variable.token} variable={variable} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <section className="mt-6 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text)]">
                    <Grid3X3 className="size-4 text-[var(--accent)]" />
                    Elements
                </div>
                <p className="mt-2 text-[12px] leading-5 text-[var(--text-muted)]">
                    Use these fields inside text blocks. Table fields such as Offer Items Table are
                    reserved for generated row data and should be placed in table elements only.
                </p>
            </section>
        </aside>
    )
}

function CanvasElement({ element }: { element: DocumentTemplateElement }) {
    if (element.kind === 'spacer') {
        return <div className="h-8 border-y border-dashed border-[var(--border)]" />
    }

    if (element.kind === 'table') {
        return (
            <div className="overflow-hidden rounded-md border border-[var(--border-strong)]">
                <div className="grid grid-cols-3 bg-[var(--surface-raised)] text-[9px] font-bold uppercase text-[var(--text-muted)]">
                    <div className="border-r border-[var(--border)] p-2">Item</div>
                    <div className="border-r border-[var(--border)] p-2">Qty</div>
                    <div className="p-2">Amount</div>
                </div>
                {[0, 1, 2].map((row) => (
                    <div key={row} className="grid grid-cols-3 text-[10px] text-[var(--text-muted)]">
                        <div className="border-r border-t border-[var(--border)] p-2">
                            {row === 0 ? element.content : 'Generated item'}
                        </div>
                        <div className="border-r border-t border-[var(--border)] p-2">1</div>
                        <div className="border-t border-[var(--border)] p-2">{'{{amount}}'}</div>
                    </div>
                ))}
            </div>
        )
    }

    if (element.kind === 'signature') {
        return (
            <div className="mt-8 max-w-[220px] border-t border-[var(--border-strong)] pt-2 text-[11px] font-medium text-[var(--text-muted)]">
                {element.content}
            </div>
        )
    }

    if (element.kind === 'heading') {
        return (
            <h2 className="text-xl font-bold leading-tight text-[var(--text)]">
                {element.content}
            </h2>
        )
    }

    return (
        <p className="text-[12px] leading-6 text-[var(--text-muted)]">
            {element.content}
        </p>
    )
}

function MockDesigner({
    description,
    elements,
    templateKey,
}: {
    description: string
    elements: DocumentTemplateElement[]
    templateKey: string
}) {
    return (
        <div className="flex min-h-0 flex-1 flex-col bg-[var(--app-bg)]">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4">
                <div className="flex items-center gap-2">
                    {[
                        { label: 'Text', icon: Type },
                        { label: 'Paragraph', icon: AlignLeft },
                        { label: 'Table', icon: Table2 },
                    ].map((tool) => {
                        const ToolIcon = tool.icon

                        return (
                            <Button key={tool.label} variant="outline" className="h-8 px-2" onClick={actionLog}>
                                <ToolIcon className="size-3.5" />
                                {tool.label}
                            </Button>
                        )
                    })}
                </div>
                <div className="hidden items-center gap-2 text-[12px] font-medium text-[var(--text-muted)] sm:flex">
                    <span>A4</span>
                    <span className="h-4 w-px bg-[var(--border)]" />
                    <span>100%</span>
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-6">
                <div
                    key={templateKey}
                    className="mx-auto aspect-[210/297] min-h-[700px] w-[min(100%,560px)] rounded-sm bg-[var(--surface)] p-10 shadow-[0_24px_80px_rgba(0,0,0,0.34)] ring-1 ring-[var(--border-strong)]"
                >
                    <div className="mb-8 flex items-start justify-between gap-8 border-b border-[var(--border)] pb-5">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--accent)]">
                                PDF Preview
                            </p>
                            <p className="mt-1 max-w-[280px] text-[11px] leading-5 text-[var(--text-muted)]">
                                {description || 'No description yet.'}
                            </p>
                        </div>
                        <FileText className="size-8 text-[var(--text-subtle)]" />
                    </div>
                    <div className="space-y-5">
                        {elements.map((element) => (
                            <CanvasElement key={element.id} element={element} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

function TemplateEditor({ templates, templateId }: { templates: MockDocumentTemplate[]; templateId: string }) {
    const router = useRouter()
    const { pushToast } = useToast()
    const initialTemplate =
        templateId === 'new'
            ? emptyTemplate
            : templates.find((template) => template.id === templateId) ?? emptyTemplate
    const [name, setName] = useState(initialTemplate.name)
    const [documentType, setDocumentType] = useState<DocumentTemplateType>(initialTemplate.documentType)
    const [description, setDescription] = useState(initialTemplate.templateJson.description)
    const [status, setStatus] = useState<'idle' | 'saving' | 'previewing'>('idle')
    const isDirty =
        name !== initialTemplate.name ||
        documentType !== initialTemplate.documentType ||
        description !== initialTemplate.templateJson.description
    const templateKey = `${templateId}:${initialTemplate.updatedAt}`

    function handleBack() {
        actionLog()

        if (isDirty && !window.confirm('Discard unsaved template changes?')) {
            return
        }

        router.push('/templates')
    }

    function runMockAction(nextStatus: 'saving' | 'previewing') {
        actionLog()
        setStatus(nextStatus)

        window.setTimeout(() => {
            setStatus('idle')
            pushToast({
                title: nextStatus === 'saving' ? 'Save queued for later' : 'Preview PDF prepared',
                description:
                    nextStatus === 'saving'
                        ? 'TODO: persist document_templates changes.'
                        : 'TODO: render a generated PDF preview.',
            })
        }, 550)
    }

    return (
        <div className="flex h-full min-h-0 bg-[var(--app-bg)]">
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <EditorSidebar
                    description={description}
                    documentType={documentType}
                    isDirty={isDirty}
                    name={name}
                    onBack={handleBack}
                    onDescriptionChange={setDescription}
                    onDocumentTypeChange={setDocumentType}
                    onNameChange={setName}
                    onPreview={() => runMockAction('previewing')}
                    onSave={() => runMockAction('saving')}
                    status={status}
                />
                <MockDesigner
                    templateKey={templateKey}
                    description={description}
                    elements={initialTemplate.templateJson.elements}
                />
            </div>
        </div>
    )
}

export function TemplatesView(props: TemplatesViewProps) {
    if (props.mode === 'library') {
        return <TemplateLibrary templates={props.templates} />
    }

    return <TemplateEditor templates={props.templates} templateId={props.templateId} />
}
