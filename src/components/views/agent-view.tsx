'use client'

import {
    Bot,
    CheckCircle2,
    CircleAlert,
    Database,
    FileSearch,
    Languages,
    MessageSquareText,
    Play,
    Radio,
    Save,
    SlidersHorizontal,
    Sparkles,
} from 'lucide-react'
import { useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
    previewAgentReply,
    saveAgentSettings,
    type PreviewAgentReplyState,
    type SaveAgentSettingsState,
} from '@/app/(dashboard)/agent/actions'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldLabel as FieldLabelRoot } from '@/components/ui/field'
import { InfoHint } from '@/components/ui/info-hint'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { organizations } from '@/db/schema'
import { defaultAgentInboundMessage } from '@/lib/agent-defaults'
import { cn } from '@/lib/utils'

const initialSaveState: SaveAgentSettingsState = {
    status: 'idle',
    message: '',
}

const initialPreviewState: PreviewAgentReplyState = {
    status: 'idle',
    message: '',
    retrievedKnowledge: [],
}

type AgentViewProps = {
    organization: typeof organizations.$inferSelect
}

function FieldLabel({ label, detail }: { label: string; detail: string }) {
    return (
        <FieldLabelRoot className="mb-2 justify-start gap-1.5">
            <Label className="text-[12px] font-semibold text-[var(--text)]">{label}</Label>
            <InfoHint content={detail} label={`${label} details`} />
        </FieldLabelRoot>
    )
}

function MessageLine({ state }: { state: SaveAgentSettingsState | PreviewAgentReplyState }) {
    if (!state.message) {
        return null
    }

    return (
        <p
            className={cn(
                'text-[12px]',
                state.status === 'error' ? 'text-[var(--error)]' : 'text-[var(--success)]',
            )}
        >
            {state.message}
        </p>
    )
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <section
            className={cn(
                'rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-[0_18px_50px_rgba(0,0,0,0.16)]',
                className,
            )}
        >
            {children}
        </section>
    )
}

function StatusPill({
    icon,
    label,
    value,
    tone = 'muted',
}: {
    icon: ReactNode
    label: string
    value: string
    tone?: 'accent' | 'success' | 'muted'
}) {
    return (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3">
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
                {icon}
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                    {label}
                </span>
            </div>
            <p
                className={cn(
                    'mt-2 text-sm font-semibold text-[var(--text)]',
                    tone === 'accent' && 'text-[var(--accent)]',
                    tone === 'success' && 'text-[var(--success)]',
                )}
            >
                {value}
            </p>
        </div>
    )
}

function CountTile({ label, value }: { label: string; value: number }) {
    return (
        <div className="border-t border-[var(--border)] py-3 first:border-t-0">
            <div className="flex items-baseline justify-between gap-3">
                <p className="text-[12px] font-medium text-[var(--text-muted)]">{label}</p>
                <p className="font-mono text-sm font-semibold tabular-nums text-[var(--text)]">
                    {value}
                </p>
            </div>
        </div>
    )
}

function RuleStep({
    index,
    title,
    description,
}: {
    index: string
    title: string
    description: string
}) {
    return (
        <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 border-t border-[var(--border)] py-4 first:border-t-0 first:pt-0 last:pb-0">
            <div className="flex size-8 items-center justify-center rounded-md bg-[var(--surface-raised)] font-mono text-[11px] font-semibold text-[var(--accent)]">
                {index}
            </div>
            <div>
                <p className="text-xs font-semibold text-[var(--text)]">{title}</p>
                <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">{description}</p>
            </div>
        </div>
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

export function AgentView({ organization }: AgentViewProps) {
    const router = useRouter()
    const [brandVoice, setBrandVoice] = useState(organization.brandVoice)
    const [replyInstructions, setReplyInstructions] = useState(organization.replyInstructions)
    const [conversationRules, setConversationRules] = useState(organization.conversationRules)
    const [defaultLanguage, setDefaultLanguage] = useState(organization.defaultLanguage)
    const [testMessage, setTestMessage] = useState(defaultAgentInboundMessage)
    const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
    const [saveIntent, setSaveIntent] = useState<'settings' | 'preview' | null>(null)

    async function saveAgentSettingsAndMaybePreview(
        previousState: SaveAgentSettingsState,
        formData: FormData,
    ) {
        const result = await saveAgentSettings(previousState, formData)

        if (result.status === 'success') {
            router.refresh()

            if (formData.get('saveIntent') === 'preview') {
                setPreviewDialogOpen(true)
            }
        }

        return result
    }

    const [saveState, saveAction, isSaving] = useActionState(
        saveAgentSettingsAndMaybePreview,
        initialSaveState,
    )
    const [previewState, previewAction, isPreviewing] = useActionState(
        previewAgentReply,
        initialPreviewState,
    )
    const [showSaveLoading, startSaveLoading] = useMinimumLoading(isSaving)
    const [showPreviewLoading, startPreviewLoading] = useMinimumLoading(isPreviewing)
    const statusLabel = organization.isAgentOnline ? 'Online' : 'Offline'

    function handleSaveSubmit(event: FormEvent<HTMLFormElement>) {
        const submitter = (event.nativeEvent as SubmitEvent).submitter
        const intent =
            submitter instanceof HTMLButtonElement && submitter.value === 'preview'
                ? 'preview'
                : 'settings'

        setSaveIntent(intent)
        startSaveLoading()
    }

    return (
        <>
            <div className="h-full overflow-auto px-4 py-5 sm:px-6 lg:px-7">
                <div className="mx-auto grid max-w-7xl gap-5">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                        <Panel className="p-5">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-[var(--text)]">
                                        Prompt Weight
                                    </p>
                                </div>
                                <Sparkles className="size-4 text-[var(--accent)]" />
                            </div>
                            <div className="mt-5">
                                <CountTile label="Brand voice" value={brandVoice.length} />
                                <CountTile
                                    label="Reply instructions"
                                    value={replyInstructions.length}
                                />
                                <CountTile
                                    label="Conversation rules"
                                    value={conversationRules.length}
                                />
                            </div>
                        </Panel>
                    </div>

                    <form
                        action={saveAction}
                        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]"
                        onSubmit={handleSaveSubmit}
                    >
                        <input type="hidden" name="organizationId" value={organization.id} />

                        <Panel className="overflow-hidden">
                            <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4 sm:px-6">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <SlidersHorizontal className="size-4 text-[var(--accent)]" />
                                            <h2 className="text-sm font-semibold text-[var(--text)]">
                                                Behavior Console
                                            </h2>
                                            <InfoHint
                                                content="These policy blocks are sent into every generated reply."
                                                label="Behavior console details"
                                            />
                                        </div>
                                    </div>
                                    <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                                            Language
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-[var(--text)]">
                                            {defaultLanguage}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid gap-5 p-5 sm:p-6">
                                <Field>
                                    <FieldLabel
                                        label="Brand Voice"
                                        detail="Tone, diction, and sales posture"
                                    />
                                    <Textarea
                                        name="brandVoice"
                                        value={brandVoice}
                                        onChange={(event) => setBrandVoice(event.target.value)}
                                        rows={5}
                                        className="min-h-36 text-[13px] leading-6"
                                    />
                                </Field>

                                <div className="grid gap-5 lg:grid-cols-2">
                                    <Field>
                                        <FieldLabel
                                            label="Reply Instructions"
                                            detail="Formatting and response style"
                                        />
                                        <Textarea
                                            name="replyInstructions"
                                            value={replyInstructions}
                                            onChange={(event) =>
                                                setReplyInstructions(event.target.value)
                                            }
                                            rows={8}
                                            className="min-h-56 text-[13px] leading-6"
                                        />
                                    </Field>

                                    <Field>
                                        <FieldLabel
                                            label="Conversation Rules"
                                            detail="When to answer, ask, or qualify"
                                        />
                                        <Textarea
                                            name="conversationRules"
                                            value={conversationRules}
                                            onChange={(event) =>
                                                setConversationRules(event.target.value)
                                            }
                                            rows={8}
                                            className="min-h-56 text-[13px] leading-6"
                                        />
                                    </Field>
                                </div>

                                <Field>
                                    <FieldLabel
                                        label="Default Language"
                                        detail="Fixed language for every reply"
                                    />
                                    <div className="relative max-w-sm">
                                        <Languages className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                                        <Select
                                            name="defaultLanguage"
                                            value={defaultLanguage}
                                            onValueChange={setDefaultLanguage}
                                        >
                                            <SelectTrigger className="h-10 py-2 pl-9 text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Indonesian">
                                                    Indonesian
                                                </SelectItem>
                                                <SelectItem value="English">English</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </Field>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4 sm:px-6">
                                <MessageLine state={saveState} />
                                <div className="ml-auto flex items-center gap-2">
                                    <Button
                                        type="submit"
                                        name="saveIntent"
                                        value="settings"
                                        loading={showSaveLoading && saveIntent === 'settings'}
                                        icon={<Save className="size-3.5" />}
                                        variant="outline"
                                        className="active:translate-y-px"
                                    >
                                        Save Settings
                                    </Button>
                                    <Button
                                        type="submit"
                                        name="saveIntent"
                                        value="preview"
                                        loading={showSaveLoading && saveIntent === 'preview'}
                                        icon={<Play className="size-3.5" />}
                                        className="active:translate-y-px"
                                    >
                                        Save & Preview
                                    </Button>
                                </div>
                            </div>
                        </Panel>

                        <div className="grid gap-5 content-start">
                            <Panel className="p-5">
                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
                                        <MessageSquareText className="size-4 text-[var(--accent)]" />
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-sm font-semibold text-[var(--text)]">
                                            Reply Rehearsal
                                        </h2>
                                        <InfoHint
                                            content="Preview runs after saving and shows the reply plus vault snippets used by retrieval."
                                            label="Reply rehearsal details"
                                        />
                                    </div>
                                </div>
                                <div className="mt-5 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-4">
                                    <p className="text-[12px] font-semibold text-[var(--text)]">
                                        Current sample
                                    </p>
                                    <p className="mt-2 max-h-24 overflow-hidden text-[12px] leading-5 text-[var(--text-muted)]">
                                        {testMessage}
                                    </p>
                                </div>
                            </Panel>

                            <Panel className="p-5">
                                <div className="mb-1 flex items-center gap-2">
                                    <FileSearch className="size-4 text-[var(--accent)]" />
                                    <h2 className="text-sm font-semibold text-[var(--text)]">
                                        Generation Order
                                    </h2>
                                    <InfoHint
                                        content="Preview follows the same message, retrieval, and prompt assembly order as production."
                                        label="Generation order details"
                                    />
                                </div>
                                <div className="mt-4">
                                    <RuleStep
                                        index="01"
                                        title="Read inbound"
                                        description="CRM writes stay off during preview."
                                    />
                                    <RuleStep
                                        index="02"
                                        title="Retrieve vault"
                                        description="Knowledge chunks show after generation."
                                    />
                                    <RuleStep
                                        index="03"
                                        title="Apply policy"
                                        description="Voice, rules, and language compile into the prompt."
                                    />
                                </div>
                            </Panel>
                        </div>
                    </form>
                </div>
            </div>

            <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
                <DialogContent className="max-w-[900px] overflow-hidden p-0">
                    <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
                        <DialogHeader className="pr-8">
                            <DialogTitle className="flex items-center gap-2">
                                <span className="flex size-7 items-center justify-center rounded-md bg-[var(--accent-soft)]">
                                    <Play className="size-3.5 text-[var(--accent)]" />
                                </span>
                                Save & Preview
                            </DialogTitle>
                        </DialogHeader>
                    </div>

                    <div className="max-h-[calc(min(88vh,760px)-82px)] overflow-y-auto p-5">
                        <form
                            action={previewAction}
                            className="space-y-4"
                            onSubmit={() => startPreviewLoading()}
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

                            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
                                <div className="mb-4 flex items-start justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Bot className="size-3.5 text-[var(--accent)]" />
                                            <h3 className="text-xs font-semibold text-[var(--text)]">
                                                Test Prompt
                                            </h3>
                                            <InfoHint
                                                content="Preview uses saved settings without writing CRM data."
                                                label="Test prompt details"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <FieldLabel
                                    label="Inbound Message"
                                    detail="Saved settings are included"
                                />
                                <Textarea
                                    name="testMessage"
                                    value={testMessage}
                                    onChange={(event) => setTestMessage(event.target.value)}
                                    rows={2}
                                    className="min-h-24 resize-y text-[13px] leading-6"
                                />

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                    <MessageLine state={previewState} />
                                    <Button
                                        type="submit"
                                        loading={showPreviewLoading}
                                        icon={<Play className="size-3.5" />}
                                        className="ml-auto active:translate-y-px"
                                    >
                                        Preview
                                    </Button>
                                </div>
                            </div>
                        </form>

                        <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                            <div className="mb-3 flex items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Play className="size-3.5 text-[var(--accent)]" />
                                        <h3 className="text-xs font-semibold text-[var(--text)]">
                                            Preview Reply
                                        </h3>
                                        <InfoHint
                                            content="Gemini response generated with vault retrieval."
                                            label="Preview reply details"
                                        />
                                    </div>
                                </div>
                            </div>

                            {previewState.warning ? (
                                <p className="mb-3 rounded-md border border-[color:var(--warn)]/15 bg-[var(--warn-soft)] px-3 py-2 text-[12px] text-[var(--warn)]">
                                    {previewState.warning}
                                </p>
                            ) : null}
                            <div className="min-h-28 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-[13px] leading-6 text-[var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
                                {previewState.replyText ? (
                                    <p className="whitespace-pre-wrap">{previewState.replyText}</p>
                                ) : (
                                    <div className="flex min-h-10 items-center justify-center text-center">
                                        <p className="max-w-[280px] text-[12px] leading-5 text-[var(--text-muted)]">
                                            Run a preview to see the generated messaging reply.
                                        </p>
                                    </div>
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
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {previewState.retrievedKnowledge.map((chunk) => (
                                            <div
                                                key={chunk.id}
                                                className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[12px]"
                                            >
                                                <span className="min-w-0 truncate text-[var(--text-muted)]">
                                                    {chunk.sourceName}
                                                </span>
                                                <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                                                    {Math.round(chunk.similarity * 100)}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 py-2">
                                        {previewState.status === 'error' ? (
                                            <CircleAlert className="size-3.5 text-[var(--error)]" />
                                        ) : (
                                            <CheckCircle2 className="size-3.5 text-[var(--text-muted)]" />
                                        )}
                                        <p className="text-[12px] text-[var(--text-muted)]">
                                            No knowledge chunks retrieved yet.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
