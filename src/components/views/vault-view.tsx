'use client'

import {
    Bot,
    Database,
    FileUp,
    Languages,
    Play,
    Save,
    SlidersHorizontal,
    UploadCloud,
} from 'lucide-react'
import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    previewAgentReply,
    saveAgentSettings,
    uploadKnowledgeFile,
    type PreviewAgentReplyState,
    type SaveAgentSettingsState,
    type UploadKnowledgeState,
} from '@/app/(dashboard)/vault/actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { SectionHeader } from '@/components/ui/section-header'
import type { organizations } from '@/db/schema'
import { knowledgeSources, unanswered } from '@/lib/mock-data'
import type { KnowledgeSourceSummary } from '@/lib/knowledge-vault'
import { actionLog } from '@/lib/utils'

const initialUploadState: UploadKnowledgeState = {
    status: 'idle',
    message: '',
}

const initialSaveState: SaveAgentSettingsState = {
    status: 'idle',
    message: '',
}

const initialPreviewState: PreviewAgentReplyState = {
    status: 'idle',
    message: '',
    retrievedKnowledge: [],
}

const fieldClassName =
    'w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs text-[var(--text)] outline-none transition placeholder:text-[var(--text-subtle)] focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-soft)]'

type VaultViewProps = {
    organization: typeof organizations.$inferSelect
    sources: KnowledgeSourceSummary[]
}

function FieldLabel({ label, detail }: { label: string; detail: string }) {
    return (
        <div className="mb-2 flex items-end justify-between gap-4">
            <label className="text-xs font-semibold text-[var(--text)]">{label}</label>
            <span className="text-right text-[12px] text-[var(--text-muted)]">{detail}</span>
        </div>
    )
}

function MessageLine({ state }: { state: SaveAgentSettingsState | PreviewAgentReplyState }) {
    if (!state.message) {
        return null
    }

    return (
        <p
            className={
                state.status === 'error'
                    ? 'text-[12px] text-[var(--error)]'
                    : 'text-[12px] text-[var(--success)]'
            }
        >
            {state.message}
        </p>
    )
}

function useMinimumLoading(isPending: boolean, minimumMs = 600) {
    const [visible, setVisible] = useState(false)
    const startedAt = useRef<number | null>(null)

    function startLoading() {
        startedAt.current = Date.now()
        setVisible(true)
    }

    useEffect(() => {
        if (isPending || !visible || startedAt.current === null) {
            return undefined
        }

        const elapsed = Date.now() - startedAt.current
        const remaining = Math.max(minimumMs - elapsed, 0)

        const timeout = setTimeout(() => {
            startedAt.current = null
            setVisible(false)
        }, remaining)

        return () => {
            clearTimeout(timeout)
        }
    }, [isPending, minimumMs, visible])

    return [visible || isPending, startLoading] as const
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
    const formRef = useRef<HTMLFormElement>(null)
    const [brandVoice, setBrandVoice] = useState(organization.brandVoice)
    const [replyInstructions, setReplyInstructions] = useState(organization.replyInstructions)
    const [conversationRules, setConversationRules] = useState(organization.conversationRules)
    const [defaultLanguage, setDefaultLanguage] = useState(organization.defaultLanguage)
    const [testMessage, setTestMessage] = useState(
        'Halo, saya mau tanya paket yang cocok untuk bisnis saya.',
    )
    const [uploadState, formAction, isUploading] = useActionState(
        uploadKnowledgeFile,
        initialUploadState,
    )
    const [saveState, saveAction, isSaving] = useActionState(saveAgentSettings, initialSaveState)
    const [previewState, previewAction, isPreviewing] = useActionState(
        previewAgentReply,
        initialPreviewState,
    )
    const [showSaveLoading, startSaveLoading] = useMinimumLoading(isSaving)
    const [showPreviewLoading, startPreviewLoading] = useMinimumLoading(isPreviewing)
    const visibleSources =
        sources.length > 0
            ? sources.map((source) => ({
                  name: source.sourceName,
                  chunks: source.chunks,
                  indexedAt: source.indexedAt,
                  size: getSourceSize(source.chunks),
                  status: source.status,
                  progress: 100,
              }))
            : knowledgeSources.map((source, index) => ({
                  name: source.name,
                  chunks: source.chunks,
                  indexedAt: '',
                  size: source.size,
                  status: source.status,
                  progress:
                      source.status === 'indexed' ? 100 : index === 3 ? 72 : index === 4 ? 34 : 0,
              }))

    useEffect(() => {
        if (uploadState.status === 'success') {
            formRef.current?.reset()
            router.refresh()
        }
    }, [router, uploadState.status])

    useEffect(() => {
        if (saveState.status === 'success') {
            router.refresh()
        }
    }, [router, saveState.status])

    return (
        <div className="h-full overflow-auto px-7 py-6">
            <div className="mb-5">
                <h2 className="text-[14px] font-semibold text-[var(--text)]">Knowledge Vault</h2>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                    RAG sources · AI personality
                </p>
            </div>

            <div className="grid grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)] gap-5 max-[1100px]:grid-cols-1">
                <div className="space-y-5">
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
                                            <div
                                                key={source.name}
                                                className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-3"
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
                                            </div>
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

                    <Card className="p-5">
                        <SectionHeader
                            title="AI Personality"
                            subtitle="Organization-level behavior for Telegram replies"
                            action={<SlidersHorizontal className="size-4 text-[var(--accent)]" />}
                        />

                        <form action={saveAction} className="space-y-5" onSubmit={startSaveLoading}>
                            <input type="hidden" name="organizationId" value={organization.id} />

                            <section>
                                <FieldLabel
                                    label="Brand Voice"
                                    detail="How the agent should sound"
                                />
                                <textarea
                                    name="brandVoice"
                                    value={brandVoice}
                                    onChange={(event) => setBrandVoice(event.target.value)}
                                    rows={4}
                                    className={fieldClassName}
                                />
                            </section>

                            <section>
                                <FieldLabel
                                    label="Reply Instructions"
                                    detail="Formatting and response style"
                                />
                                <textarea
                                    name="replyInstructions"
                                    value={replyInstructions}
                                    onChange={(event) => setReplyInstructions(event.target.value)}
                                    rows={5}
                                    className={fieldClassName}
                                />
                            </section>

                            <section>
                                <FieldLabel
                                    label="Conversation Rules"
                                    detail="When to answer, ask, or qualify"
                                />
                                <textarea
                                    name="conversationRules"
                                    value={conversationRules}
                                    onChange={(event) => setConversationRules(event.target.value)}
                                    rows={6}
                                    className={fieldClassName}
                                />
                            </section>

                            <section>
                                <FieldLabel
                                    label="Default Language"
                                    detail="Fixed language for every reply"
                                />
                                <div className="relative">
                                    <Languages className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                                    <select
                                        name="defaultLanguage"
                                        value={defaultLanguage}
                                        onChange={(event) => setDefaultLanguage(event.target.value)}
                                        className={`${fieldClassName} appearance-none pl-9`}
                                    >
                                        <option value="Indonesian">Indonesian</option>
                                        <option value="English">English</option>
                                    </select>
                                </div>
                            </section>

                            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                                <MessageLine state={saveState} />
                                <Button
                                    type="submit"
                                    loading={showSaveLoading}
                                    icon={<Save className="size-3.5" />}
                                    className="ml-auto"
                                >
                                    Save Settings
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>

                <div className="space-y-5">
                    {/* <Card className="p-5">
            <SectionHeader
              title="Unanswered Questions"
              subtitle="Train AI with corrective answers"
              action={<Badge tone="warn" className="bg-[var(--warn-soft)] font-bold">{unanswered.length} new</Badge>}
            />
            <div className="space-y-2">
              {unanswered.map((item) => (
                <div key={item.question} className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-3">
                  <div className="mb-2 flex items-start justify-between gap-4">
                    <p className="min-w-0 text-xs font-semibold text-[var(--text)]">&quot;{item.question}&quot;</p>
                    <div className="shrink-0 text-right">
                      <p className="text-[12px] font-bold text-[var(--warn)]">x{item.count}</p>
                      <p className="text-[12px] text-[var(--text-subtle)]">{item.date}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type corrective answer..."
                      className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-[var(--app-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none transition focus:border-[var(--accent-border)]"
                      onFocus={actionLog}
                    />
                    <Button onClick={actionLog}>
                      Save
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card> */}

                    <Card className="p-5">
                        <SectionHeader
                            title="Test Prompt"
                            subtitle="Preview the next reply without writing CRM data"
                            action={<Bot className="size-4 text-[var(--accent)]" />}
                        />

                        <form
                            action={previewAction}
                            className="space-y-4"
                            onSubmit={startPreviewLoading}
                        >
                            <input type="hidden" name="organizationId" value={organization.id} />
                            <input type="hidden" name="brandVoice" value={brandVoice} />
                            <input
                                type="hidden"
                                name="replyInstructions"
                                value={replyInstructions}
                            />
                            <input
                                type="hidden"
                                name="conversationRules"
                                value={conversationRules}
                            />
                            <input type="hidden" name="defaultLanguage" value={defaultLanguage} />

                            <div>
                                <FieldLabel
                                    label="Inbound Message"
                                    detail="Draft settings are included"
                                />
                                <textarea
                                    name="testMessage"
                                    value={testMessage}
                                    onChange={(event) => setTestMessage(event.target.value)}
                                    rows={5}
                                    className={fieldClassName}
                                />
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <MessageLine state={previewState} />
                                <Button
                                    type="submit"
                                    loading={showPreviewLoading}
                                    icon={<Play className="size-3.5" />}
                                    className="ml-auto"
                                >
                                    Preview
                                </Button>
                            </div>
                        </form>
                    </Card>

                    <Card className="p-5">
                        <SectionHeader
                            title="Preview Reply"
                            subtitle="Gemini response using vault retrieval"
                        />
                        {previewState.warning ? (
                            <p className="mb-3 rounded-md bg-[var(--warn-soft)] px-3 py-2 text-[12px] text-[var(--warn)]">
                                {previewState.warning}
                            </p>
                        ) : null}
                        <div className="min-h-[148px] rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs leading-5 text-[var(--text)]">
                            {previewState.replyText ? (
                                <p className="whitespace-pre-wrap">{previewState.replyText}</p>
                            ) : (
                                <p className="text-[var(--text-muted)]">
                                    Run a preview to see the generated Telegram reply.
                                </p>
                            )}
                        </div>

                        <div className="mt-4 border-t border-[var(--border)] pt-4">
                            <div className="mb-2 flex items-center gap-2">
                                <Database className="size-3.5 text-[var(--accent)]" />
                                <p className="text-xs font-semibold text-[var(--text)]">
                                    Retrieved Knowledge
                                </p>
                            </div>
                            {previewState.retrievedKnowledge?.length ? (
                                <div className="space-y-2">
                                    {previewState.retrievedKnowledge.map((chunk) => (
                                        <div
                                            key={chunk.id}
                                            className="flex items-center justify-between gap-3 rounded-md bg-[var(--surface-raised)] px-3 py-2 text-[12px]"
                                        >
                                            <span className="min-w-0 truncate text-[var(--text-muted)]">
                                                {chunk.sourceName}
                                            </span>
                                            <span className="shrink-0 font-semibold text-[var(--text)]">
                                                {Math.round(chunk.similarity * 100)}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-[12px] text-[var(--text-muted)]">
                                    No knowledge chunks retrieved yet.
                                </p>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    )
}
