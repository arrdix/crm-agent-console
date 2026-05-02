'use client'

import { FileUp, UploadCloud } from 'lucide-react'
import { useActionState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
    uploadKnowledgeFile,
    type UploadKnowledgeState,
} from '@/app/(dashboard)/vault/actions'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { SectionHeader } from '@/components/ui/section-header'
import type { organizations } from '@/db/schema'
import type { KnowledgeSourceSummary } from '@/lib/knowledge-vault'
import { actionLog, cn } from '@/lib/utils'

const initialUploadState: UploadKnowledgeState = {
    status: 'idle',
    message: '',
}

type VaultViewProps = {
    organization: typeof organizations.$inferSelect
    sources: KnowledgeSourceSummary[]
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

function getSourceSize(chunks: number) {
    const estimatedMb = Math.max(0.1, chunks * 0.018)
    return estimatedMb >= 1
        ? `${estimatedMb.toFixed(1)} MB`
        : `${Math.round(estimatedMb * 1000)} KB`
}

export function VaultView({ organization, sources }: VaultViewProps) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const formRef = useRef<HTMLFormElement>(null)
    const [uploadState, formAction, isUploading] = useActionState(
        uploadKnowledgeFile,
        initialUploadState,
    )
    const visibleSources = sources.map((source) => ({
        name: source.sourceName,
        chunks: source.chunks,
        indexedAt: source.indexedAt,
        size: getSourceSize(source.chunks),
        status: source.status,
        progress: 100,
    }))
    const selectedSourceName = searchParams.get('source')

    useEffect(() => {
        if (uploadState.status === 'success') {
            formRef.current?.reset()
            router.refresh()
        }
    }, [router, uploadState.status])

    return (
        <div className="h-full overflow-auto px-7 py-6">
            <div className="mb-5">
                <h2 className="text-[14px] font-semibold text-[var(--text)]">Knowledge Vault</h2>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                    RAG sources
                </p>
            </div>

            <div className="max-w-5xl">
                <div>
                    <Card className="p-5">
                        <SectionHeader title="Upload Sources" />

                        <form ref={formRef} action={formAction} className="mb-5">
                            <input type="hidden" name="organizationId" value={organization.id} />
                            <label className="group flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] px-4 py-8 text-center transition hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)]">
                                <input
                                    type="file"
                                    name="file"
                                    required
                                    accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                    className="sr-only"
                                    onChange={() => formRef.current?.requestSubmit()}
                                />
                                <span className="mb-3 flex size-14 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] transition group-hover:border-[var(--accent)]">
                                    <UploadCloud className="size-6" strokeWidth={1.8} />
                                </span>
                                <span className="text-xs font-semibold text-[var(--text)]">
                                    Drop files to upload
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

                        <div>
                            <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                                Uploaded Sources
                            </p>
                            <div className="space-y-2">
                                {visibleSources.length > 0 ? (
                                    visibleSources.map((source) => {
                                        const isIndexed = source.status === 'indexed'
                                        const isQueued = source.status === 'queued'
                                        return (
                                            <button
                                                key={source.name}
                                                type="button"
                                                onClick={() => {
                                                    actionLog()
                                                    router.replace(
                                                        `/vault?source=${encodeURIComponent(source.name)}`,
                                                        { scroll: false },
                                                    )
                                                }}
                                                className={cn(
                                                    'w-full rounded-md border bg-[var(--surface-raised)] px-3 py-3 text-left transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]',
                                                    selectedSourceName === source.name
                                                        ? 'border-[var(--accent-border)] shadow-[0_0_0_1px_var(--accent-border)]'
                                                        : 'border-[var(--border)]',
                                                )}
                                            >
                                                <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3">
                                                    <div className="flex min-w-0 items-start gap-3">
                                                        <span className="mt-0.5 rounded bg-[var(--error-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--error)]">
                                                            {getFileType(source.name)}
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-xs font-semibold text-[var(--text)]">
                                                                {source.name}
                                                            </p>
                                                            <p className="mt-0.5 text-[12px] text-[var(--text-subtle)]">
                                                                {isIndexed && source.indexedAt
                                                                    ? `Indexed ${formatIndexedAt(source.indexedAt)} · `
                                                                    : ''}
                                                                {source.chunks || isIndexed
                                                                    ? `${source.chunks} chunks vectorized`
                                                                    : '0% · 0 / -- chunks'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className="text-[12px] text-[var(--text-muted)]">
                                                        {source.size}
                                                    </span>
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
                                            </button>
                                        )
                                    })
                                ) : (
                                    <EmptyState
                                        title="No knowledge sources"
                                        description="Upload a TXT, MD, PDF, or DOCX file to train the retrieval index."
                                    />
                                )}
                            </div>
                        </div>
                    </Card>

                </div>
            </div>
        </div>
    )
}
