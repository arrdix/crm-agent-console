'use client'

import { Bot, FileUp, LoaderCircle, Trash2, UploadCloud } from 'lucide-react'
import {
    type KeyboardEvent,
    type MouseEvent,
    useActionState,
    useCallback,
    useEffect,
    useRef,
    useState,
    useTransition,
} from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
    deleteKnowledgeSource,
    turnAgentOnline,
    uploadKnowledgeFile,
    type DeleteKnowledgeSourceState,
    type TurnAgentOnlineState,
    type UploadKnowledgeState,
} from '@/app/(dashboard)/vault/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { KnowledgePromptArtwork } from '@/components/ui/knowledge-prompt-artwork'
import { SectionHeader } from '@/components/ui/section-header'
import type { organizations } from '@/db/schema'
import type { KnowledgeSourceSummary, KnowledgeType } from '@/lib/knowledge-vault'
import { actionLog, cn } from '@/lib/utils'

const initialUploadState: UploadKnowledgeState = {
    status: 'idle',
    message: '',
}

const initialTurnAgentOnlineState: TurnAgentOnlineState = {
    status: 'idle',
    message: '',
}

const knowledgeSections: Array<{
    type: KnowledgeType
    title: string
    description: string
}> = [
    {
        type: 'product',
        title: 'Product Knowledge',
        description: 'Product name, pricing, description, and specifications.',
    },
    {
        type: 'company',
        title: 'Company Knowledge',
        description: 'Company profile, policy, operational notes, and brand context.',
    },
    {
        type: 'active_promo',
        title: 'Active Campaign Knowledge',
        description: 'Current campaigns, short-lived offers, and limited-time context.',
    },
]

type VaultViewProps = {
    organization: typeof organizations.$inferSelect
    sources: KnowledgeSourceSummary[]
}

type VisibleSource = KnowledgeSourceSummary & {
    size: string
    progress: number
}

function formatIndexedAt(indexedAt: string) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(indexedAt))
}

function getFileType(sourceName: string) {
    const extension = sourceName.split('.').pop()?.toUpperCase()
    return extension && extension.length <= 4 ? extension : 'DOC'
}

function getFileTypeClassName(fileType: string) {
    switch (fileType) {
        case 'PDF':
            return 'bg-[var(--error-soft)] text-[var(--error)]'
        case 'DOCX':
            return 'bg-[var(--blue-soft)] text-[var(--blue)]'
        case 'MD':
            return 'bg-[var(--warn-soft)] text-[var(--warn)]'
        case 'TXT':
            return 'bg-[var(--surface-raised)] text-[var(--text-muted)]'
        default:
            return 'bg-[var(--surface-raised)] text-[var(--text-muted)]'
    }
}

function getSourceSize(chunks: number) {
    const estimatedMb = Math.max(0.1, chunks * 0.018)
    return estimatedMb >= 1
        ? `${estimatedMb.toFixed(1)} MB`
        : `${Math.round(estimatedMb * 1000)} KB`
}

function UploadSection({
    organizationId,
    type,
    title,
    description,
    sources,
    totalSourceCount,
    selectedSourceName,
    selectedKnowledgeType,
    onFirstUploadIndexed,
}: {
    organizationId: string
    type: KnowledgeType
    title: string
    description: string
    sources: VisibleSource[]
    totalSourceCount: number
    selectedSourceName: string | null
    selectedKnowledgeType: string | null
    onFirstUploadIndexed: () => void
}) {
    const router = useRouter()
    const formRef = useRef<HTMLFormElement>(null)
    const uploadStartedEmptyRef = useRef(false)
    const [sourceToDelete, setSourceToDelete] = useState<VisibleSource | null>(null)
    const [deleteState, setDeleteState] = useState<DeleteKnowledgeSourceState | null>(null)
    const [isDeleting, startDeleteTransition] = useTransition()
    const [uploadState, formAction, isUploading] = useActionState(
        uploadKnowledgeFile,
        initialUploadState,
    )

    useEffect(() => {
        if (uploadState.status !== 'success') {
            return
        }

        formRef.current?.reset()

        if (uploadStartedEmptyRef.current) {
            uploadStartedEmptyRef.current = false
            onFirstUploadIndexed()
        }

        router.refresh()
    }, [onFirstUploadIndexed, router, uploadState.status])

    function handleSelectSource(source: VisibleSource) {
        actionLog()
        router.replace(
            `/vault?type=${source.knowledgeType}&source=${encodeURIComponent(source.sourceName)}`,
            { scroll: false },
        )
    }

    function handleSourceKeyDown(event: KeyboardEvent<HTMLDivElement>, source: VisibleSource) {
        if (event.currentTarget !== event.target) {
            return
        }

        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            handleSelectSource(source)
        }
    }

    function handleOpenDeleteDialog(event: MouseEvent<HTMLButtonElement>, source: VisibleSource) {
        event.stopPropagation()
        actionLog()
        setDeleteState(null)
        setSourceToDelete(source)
    }

    function handleConfirmDelete() {
        if (!sourceToDelete) {
            return
        }

        const source = sourceToDelete
        const deletingSelected =
            selectedSourceName === source.sourceName &&
            selectedKnowledgeType === source.knowledgeType

        setDeleteState(null)
        actionLog()
        startDeleteTransition(() => {
            void deleteKnowledgeSource({
                knowledgeType: source.knowledgeType,
                sourceName: source.sourceName,
            })
                .then((result) => {
                    setDeleteState(result)

                    if (result.status !== 'success') {
                        return
                    }

                    setSourceToDelete(null)
                    router.refresh()

                    if (deletingSelected) {
                        router.replace('/vault', { scroll: false })
                    }
                })
                .catch((error) => {
                    setDeleteState({
                        status: 'error',
                        message:
                            error instanceof Error
                                ? error.message
                                : 'Knowledge source could not be deleted.',
                    })
                })
        })
    }

    return (
        <>
            <Dialog
                open={Boolean(sourceToDelete)}
                onOpenChange={(open) => {
                    if (open) {
                        return
                    }

                    setSourceToDelete(null)
                    setDeleteState(null)
                }}
            >
                <DialogContent className="max-w-[440px] p-5 sm:p-6">
                    <DialogHeader>
                        <DialogTitle>Delete source?</DialogTitle>
                        <DialogDescription>
                            This removes every indexed chunk for this {title.toLowerCase()} source.
                        </DialogDescription>
                    </DialogHeader>
                    {sourceToDelete ? (
                        <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2.5">
                            <p className="truncate text-xs font-semibold text-[var(--text)]">
                                {sourceToDelete.sourceName}
                            </p>
                            <p className="mt-1 text-[12px] text-[var(--text-muted)]">{title}</p>
                        </div>
                    ) : null}
                    {deleteState?.status === 'error' ? (
                        <p className="mt-3 text-[12px] text-[var(--error)]">
                            {deleteState.message}
                        </p>
                    ) : null}
                    <div className="mt-5 flex justify-end gap-2">
                        <Button
                            variant="outline"
                            disabled={isDeleting}
                            onClick={() => {
                                actionLog()
                                setSourceToDelete(null)
                                setDeleteState(null)
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            loading={isDeleting}
                            onClick={handleConfirmDelete}
                            icon={<Trash2 className="size-3.5" aria-hidden="true" />}
                        >
                            {isDeleting ? 'Deleting...' : 'Delete source'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Card className="flex h-full flex-col p-5">
                <div className="mb-4 flex flex-col gap-1">
                    <SectionHeader title={title} />
                    <p className="text-[12px] font-medium text-[var(--text-muted)]">
                        {description}
                    </p>
                </div>

                <form ref={formRef} action={formAction} className="mb-5">
                    <input type="hidden" name="organizationId" value={organizationId} />
                    <input type="hidden" name="knowledgeType" value={type} />
                    <label className="group flex min-h-[178px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] px-4 py-7 text-center transition hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]">
                        <input
                            type="file"
                            name="file"
                            required
                            accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            className="sr-only"
                            onChange={() => {
                                uploadStartedEmptyRef.current = totalSourceCount === 0
                                formRef.current?.requestSubmit()
                            }}
                        />
                        <span className="mb-3 flex size-12 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:border-[var(--accent)]">
                            <UploadCloud className="size-5" strokeWidth={1.8} />
                        </span>
                        <span className="text-xs font-semibold text-[var(--text)]">
                            Upload {title.toLowerCase()}
                        </span>
                        <span className="mt-1 text-[12px] font-medium text-[var(--text-muted)]">
                            PDF, DOCX, TXT, MD supported · Max 50MB
                        </span>
                        <span className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] transition group-hover:bg-[var(--accent-strong)]">
                            {isUploading ? null : <FileUp className="size-3.5" />}
                            {isUploading ? 'Uploading...' : 'Browse Files'}
                        </span>
                    </label>
                    {uploadState.message ? (
                        <p
                            className={
                                uploadState.status === 'error'
                                    ? 'mt-2 text-[12px] text-[var(--error)]'
                                    : 'mt-2 text-[12px] text-[var(--success)]'
                            }
                        >
                            {uploadState.message}
                        </p>
                    ) : null}
                </form>

                <div className="flex min-h-0 flex-1 flex-col">
                    <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        Uploaded Sources
                    </p>
                    <div className="space-y-3">
                        {sources.length > 0 ? (
                            sources.map((source) => {
                                const isIndexed = source.status === 'indexed'
                                const isQueued = source.status === 'queued'
                                const fileType = getFileType(source.sourceName)
                                const isSelected =
                                    selectedSourceName === source.sourceName &&
                                    selectedKnowledgeType === source.knowledgeType

                                return (
                                    <div
                                        key={`${source.knowledgeType}:${source.sourceName}`}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => handleSelectSource(source)}
                                        onKeyDown={(event) => handleSourceKeyDown(event, source)}
                                        className={cn(
                                            'w-full cursor-pointer rounded-lg border bg-[var(--surface-raised)] px-3.5 py-3 text-left shadow-[0_1px_2px_rgba(16,24,40,0.05)] outline-none transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:shadow-[0_8px_20px_rgba(16,24,40,0.08)] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)]',
                                            isSelected
                                                ? 'border-[var(--accent-border)] shadow-[0_0_0_1px_var(--accent-border),0_8px_20px_rgba(16,24,40,0.08)]'
                                                : 'border-[var(--border)]',
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={cn(
                                                    'rounded px-1.5 py-0.5 text-[10px] font-bold',
                                                    getFileTypeClassName(fileType),
                                                )}
                                            >
                                                {fileType}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <Badge
                                                    tone={
                                                        isIndexed
                                                            ? 'success'
                                                            : isQueued
                                                              ? 'muted'
                                                              : 'warn'
                                                    }
                                                    className="font-semibold"
                                                >
                                                    {isIndexed
                                                        ? 'Indexed'
                                                        : isQueued
                                                          ? 'Queued'
                                                          : 'Indexing...'}
                                                </Badge>
                                                <Button
                                                    variant="icon"
                                                    size="icon"
                                                    aria-label={`Delete ${source.sourceName}`}
                                                    className="size-[22px] border-[var(--error)]/20 bg-[var(--error-soft)] p-0 text-[var(--error)] hover:border-[var(--error)]/30 hover:bg-[var(--error)]/15 hover:text-[var(--error)]"
                                                    onClick={(event) =>
                                                        handleOpenDeleteDialog(event, source)
                                                    }
                                                >
                                                    <Trash2 className="size-3" aria-hidden="true" />
                                                </Button>
                                            </div>
                                        </div>
                                        <p className="mt-3 truncate text-xs font-semibold text-[var(--text)]">
                                            {source.sourceName}
                                        </p>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[var(--text-subtle)]">
                                            <span>
                                                {isIndexed && source.indexedAt
                                                    ? `Indexed ${formatIndexedAt(source.indexedAt)}`
                                                    : 'Index pending'}
                                            </span>
                                            <span aria-hidden="true"> · </span>
                                            <span>
                                                {source.chunks || isIndexed
                                                    ? `${source.chunks} chunks`
                                                    : '0 / -- chunks'}
                                            </span>
                                            <span aria-hidden="true"> · </span>
                                            <span>{source.size}</span>
                                        </div>
                                        {!isIndexed ? (
                                            <div className="mt-2">
                                                <div className="h-1 rounded-full bg-[var(--border)]">
                                                    <div
                                                        className="h-full rounded-full bg-[var(--warn)]"
                                                        style={{
                                                            width: `${source.progress}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                )
                            })
                        ) : (
                            <EmptyState
                                title={`No ${title.toLowerCase()}`}
                                description="Upload a TXT, MD, PDF, or DOCX file to train the retrieval index."
                            />
                        )}
                    </div>
                </div>
            </Card>
        </>
    )
}
export function VaultView({ organization, sources }: VaultViewProps) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const firstUploadPromptShownRef = useRef(false)
    const firstPromptTimeoutRef = useRef<number | null>(null)
    const [turnAgentOnlineState, setTurnAgentOnlineState] = useState(initialTurnAgentOnlineState)
    const [isTurningAgentOnline, startTurnAgentOnlineTransition] = useTransition()
    const [firstKnowledgePromptOpen, setFirstKnowledgePromptOpen] = useState(false)
    const visibleSources = sources.map((source) => ({
        ...source,
        size: getSourceSize(source.chunks),
        progress: 100,
    }))
    const selectedSourceName = searchParams.get('source')
    const selectedKnowledgeType = searchParams.get('type')

    useEffect(() => {
        return () => {
            if (firstPromptTimeoutRef.current) {
                window.clearTimeout(firstPromptTimeoutRef.current)
            }
        }
    }, [])

    const handleFirstUploadIndexed = useCallback(() => {
        if (firstUploadPromptShownRef.current) {
            return
        }

        firstUploadPromptShownRef.current = true
        firstPromptTimeoutRef.current = window.setTimeout(() => {
            setFirstKnowledgePromptOpen(true)
        }, 3000)
    }, [])

    function handleTurnAgentOnline() {
        actionLog()
        startTurnAgentOnlineTransition(() => {
            void turnAgentOnline()
                .then((result) => {
                    setTurnAgentOnlineState(result)

                    if (result.status === 'success') {
                        setFirstKnowledgePromptOpen(false)
                        router.refresh()
                    }
                })
                .catch((error) => {
                    setTurnAgentOnlineState({
                        status: 'error',
                        message:
                            error instanceof Error
                                ? error.message
                                : 'AI Agent could not be turned on.',
                    })
                })
        })
    }

    return (
        <div className="h-full overflow-auto px-7 py-6">
            <Dialog open={firstKnowledgePromptOpen} onOpenChange={setFirstKnowledgePromptOpen}>
                <DialogContent className="max-w-[460px] p-5 sm:p-6">
                    <KnowledgePromptArtwork variant="success" />
                    <DialogHeader className="text-center">
                        <DialogTitle className="text-base">Congrats, knowledge added</DialogTitle>
                        <DialogDescription className="mx-auto max-w-sm">
                            Your first knowledge source is indexed. Turn on the AI Agent so it can
                            start replying with this context.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-5">
                        {turnAgentOnlineState.status === 'error' ? (
                            <p className="mb-3 text-[12px] text-[var(--error)]">
                                {turnAgentOnlineState.message}
                            </p>
                        ) : null}
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    actionLog()
                                    setFirstKnowledgePromptOpen(false)
                                }}
                            >
                                Later
                            </Button>
                            <Button
                                disabled={isTurningAgentOnline}
                                onClick={handleTurnAgentOnline}
                                icon={
                                    isTurningAgentOnline ? (
                                        <LoaderCircle
                                            className="size-3.5 animate-spin"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Bot className="size-3.5" aria-hidden="true" />
                                    )
                                }
                            >
                                {isTurningAgentOnline ? 'Turning on...' : 'Turn on AI Agent'}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            <div className="mb-5">
                <h2 className="text-[14px] font-semibold text-[var(--text)]">Knowledge Vault</h2>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                    RAG sources
                </p>
            </div>

            <div className="grid w-full grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
                {knowledgeSections.map((section) => (
                    <UploadSection
                        key={section.type}
                        organizationId={organization.id}
                        type={section.type}
                        title={section.title}
                        description={section.description}
                        sources={visibleSources.filter(
                            (source) => source.knowledgeType === section.type,
                        )}
                        totalSourceCount={sources.length}
                        selectedSourceName={selectedSourceName}
                        selectedKnowledgeType={selectedKnowledgeType}
                        onFirstUploadIndexed={handleFirstUploadIndexed}
                    />
                ))}
            </div>
        </div>
    )
}
