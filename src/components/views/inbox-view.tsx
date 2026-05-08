'use client'

import {
    Bot,
    CalendarDays,
    CheckCheck,
    CircleHelp,
    CircleMinus,
    CircleUserRound,
    Hash,
    Lock,
    MoreHorizontal,
    Paperclip,
    Phone,
    Send,
    ShieldCheck,
    UserRound,
} from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { InfoHint } from '@/components/ui/info-hint'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import type {
    QualificationPillar,
    QualificationPillarState,
    QualificationStatus,
    QualificationSummary,
} from '@/lib/qualification'
import { qualificationStatusColor } from '@/lib/qualification'
import { actionLog, cn } from '@/lib/utils'

type ConversationMessage = {
    id: string
    role: 'ai' | 'user' | 'human'
    text: string
    time: string
}

type Conversation = {
    id: string
    name: string
    platform: 'telegram' | 'whatsapp'
    externalContactId: string
    telegramUserId: string
    phone: string
    firstContact: string
    intent: string
    tone: 'accent' | 'success' | 'warn' | 'error' | 'purple' | 'blue' | 'muted'
    qualificationScore: number
    qualificationStatus: {
        status: QualificationStatus
        label: string
        tone: 'accent' | 'success' | 'warn' | 'error' | 'purple' | 'blue' | 'muted'
    }
    qualificationSummary: QualificationSummary
    summary: string
    time: string
    unread: number
    messages: ConversationMessage[]
}

type InboxViewProps = {
    conversations: Conversation[]
}

function getInitials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean)

    if (parts.length === 0) {
        return '?'
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase()
    }

    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

const qualificationPillarMeta: Array<{ key: QualificationPillar; label: string }> = [
    { key: 'intent', label: 'Intent' },
    { key: 'budget', label: 'Budget' },
    { key: 'timeline', label: 'Timeline' },
    { key: 'authority', label: 'Authority' },
]

function stateTone(state: QualificationPillarState) {
    if (state === 'identified') {
        return 'success'
    }

    if (state === 'negated') {
        return 'error'
    }

    return 'muted'
}

function stateLabel(state: QualificationPillarState) {
    if (state === 'identified') {
        return 'Identified'
    }

    if (state === 'negated') {
        return 'Negated'
    }

    return 'Unknown'
}

function StateIcon({ state }: { state: QualificationPillarState }) {
    if (state === 'identified') {
        return <ShieldCheck className="size-3.5 text-[var(--success)]" />
    }

    if (state === 'negated') {
        return <CircleMinus className="size-3.5 text-[var(--error)]" />
    }

    return <CircleHelp className="size-3.5 text-[var(--text-subtle)]" />
}

function qualificationStyle(status: QualificationStatus): CSSProperties {
    const colors = qualificationStatusColor(status)

    return {
        backgroundColor: colors.backgroundColor,
        borderColor: colors.borderColor,
        color: colors.textColor,
    }
}

function qualificationProgressStyle(status: QualificationStatus): CSSProperties {
    return {
        backgroundColor: qualificationStatusColor(status).progressColor,
    }
}

function platformLabel(platform: Conversation['platform']) {
    return platform === 'whatsapp' ? 'WhatsApp' : 'Telegram'
}

export function InboxView({ conversations }: InboxViewProps) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const [selectedChatId, setSelectedChatId] = useState<string | null>(
        conversations[0]?.id ?? null,
    )
    const conversationParam = searchParams.get('conversation')
    const validConversationParam =
        conversationParam && conversations.some((conversation) => conversation.id === conversationParam)
            ? conversationParam
            : null
    const chat =
        conversations.find(
            (conversation) => conversation.id === (validConversationParam ?? selectedChatId),
        ) ?? conversations[0]
    const clientInitials = chat ? getInitials(chat.name) : ''
    const qualificationScore = chat ? Math.max(0, Math.min(100, chat.qualificationScore)) : 0
    const headerContactLine = chat ? chat.phone || `${platformLabel(chat.platform)} ${chat.externalContactId}` : ''

    if (!chat) {
        return (
            <div className="flex h-full items-center justify-center bg-[var(--app-bg)] p-6">
                <EmptyState
                    title="No conversations yet"
                    description="New messaging leads will appear here."
                />
            </div>
        )
    }

    return (
        <div className="flex h-full min-h-0 overflow-hidden">
            <aside className="relative z-20 flex w-[350px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--app-bg)]">
                <div className="border-b border-[var(--border)] p-4">
                    <p className="text-[12px] uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                        Inbox
                    </p>
                    <h2 className="mt-1 text-sm font-semibold text-[var(--text)]">
                        Live conversations
                    </h2>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-2">
                    {conversations.map((item) => (
                        <Button
                            key={item.id}
                            variant="ghost"
                            onClick={() => {
                                actionLog()
                                setSelectedChatId(item.id)
                                router.replace(`/inbox?conversation=${encodeURIComponent(item.id)}`, {
                                    scroll: false,
                                })
                            }}
                            className={cn(
                                'mb-1 block w-full rounded-lg border p-3 text-left transition',
                                item.id === chat.id
                                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                                    : 'border-transparent hover:bg-[var(--surface)]',
                            )}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs font-semibold text-[var(--text)]">
                                    {item.name}
                                </p>
                                <span className="text-[12px] text-[var(--text-subtle)]">
                                    {item.time}
                                </span>
                            </div>
                            <div className="mt-2 flex items-center gap-2">
                                <Badge
                                    tone={item.tone}
                                    className="border"
                                    style={qualificationStyle(item.qualificationStatus.status)}
                                >
                                    {item.intent}
                                </Badge>
                                <Badge tone={item.platform === 'whatsapp' ? 'success' : 'blue'}>
                                    {platformLabel(item.platform)}
                                </Badge>
                                {item.unread ? (
                                    <span className="ml-auto rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-contrast)]">
                                        {item.unread}
                                    </span>
                                ) : null}
                            </div>
                            <p className="mt-2 line-clamp-2 text-[12px] leading-4 text-[var(--text-muted)]">
                                {item.summary}
                            </p>
                        </Button>
                    ))}
                </div>
            </aside>

            <section className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--app-bg)]">
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] px-5">
                    <div>
                        <h2 className="text-sm font-semibold text-[var(--text)]">{chat.name}</h2>
                        <p className="max-w-[320px] truncate text-[12px] text-[var(--text-muted)]">
                            {headerContactLine}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge
                            tone={chat.tone}
                            className="border"
                            style={qualificationStyle(chat.qualificationStatus.status)}
                        >
                            {chat.intent}
                        </Badge>
                        <Badge tone={chat.platform === 'whatsapp' ? 'success' : 'blue'}>
                            {platformLabel(chat.platform)}
                        </Badge>
                        <Button
                            variant="icon"
                            onClick={actionLog}
                            icon={<MoreHorizontal className="size-4" />}
                            className="size-auto p-1.5"
                        />
                    </div>
                </div>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-5">
                    {chat.messages.length === 0 ? (
                        <EmptyState
                            title="No messages in this thread"
                            description="No stored messages found."
                        />
                    ) : null}
                    {chat.messages.map((message) => {
                        const isAi = message.role === 'ai'
                        const isClient = message.role === 'user'
                        return (
                            <div
                                key={message.id}
                                className={cn(
                                    'flex gap-3',
                                    isClient ? 'justify-start' : 'justify-end',
                                )}
                            >
                                {isClient ? (
                                    <Avatar className="mt-0.5 size-7" aria-label={chat.name}>
                                        <AvatarFallback className="text-[10px] font-semibold">
                                            {clientInitials}
                                        </AvatarFallback>
                                    </Avatar>
                                ) : null}
                                <div
                                    className={cn(
                                        'max-w-[72%] rounded-lg border p-3',
                                        isClient
                                            ? 'border-[var(--border)] bg-[var(--surface)]'
                                            : 'border-[var(--accent-border)] bg-[var(--accent-soft)]',
                                    )}
                                >
                                    <p className="text-xs leading-5 text-[var(--text)]">
                                        {message.text}
                                    </p>
                                    <div className="mt-2 flex items-center justify-end gap-1.5 text-[12px] text-[var(--text-subtle)]">
                                        <span>{message.time}</span>
                                        {!isClient ? (
                                            <CheckCheck className="size-3 text-[var(--accent)]" />
                                        ) : null}
                                    </div>
                                </div>
                                {!isClient ? (
                                    isAi ? (
                                        <Bot className="mt-1 size-5 text-[var(--accent)]" />
                                    ) : (
                                        <UserRound className="mt-1 size-5 text-[var(--text-muted)]" />
                                    )
                                ) : null}
                            </div>
                        )
                    })}
                </div>
                <div className="border-t border-[var(--border)] p-4">
                    <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 opacity-70">
                        <Button
                            variant="ghost"
                            disabled
                            icon={<Paperclip className="size-4" />}
                            className="rounded p-2 text-[color:var(--text-subtle)]"
                        />
                        <div className="flex flex-1 items-center gap-2">
                            <Lock className="size-3.5 text-[var(--text-subtle)]" />
                            <Input
                                className="h-auto flex-1 border-0 bg-transparent p-0 text-xs text-[var(--text-muted)] focus-visible:ring-0"
                                placeholder="Manual replies are not enabled yet."
                                disabled
                            />
                        </div>
                        <Button
                            variant="soft"
                            disabled
                            icon={<Send className="size-4" />}
                            className="rounded-md bg-[var(--surface-raised)] p-2 text-[color:var(--text-subtle)]"
                        />
                    </div>
                </div>
            </section>

            <aside className="relative z-0 min-h-0 w-[400px] shrink-0 overflow-y-auto border-l border-[var(--border)] bg-[var(--app-bg)] p-4">
                <Card className="p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-[12px] text-[var(--text-muted)]">User Info</p>
                            <h3 className="mt-1 truncate text-sm font-semibold text-[var(--text)]">
                                {chat.name}
                            </h3>
                        </div>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                            <CircleUserRound className="size-4" />
                        </span>
                    </div>
                    <div className="mt-4 space-y-3">
                        <div className="flex items-start gap-2.5">
                            <Hash className="mt-0.5 size-3.5 shrink-0 text-[var(--text-subtle)]" />
                            <div className="min-w-0">
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-subtle)]">
                                    Contact ID
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[var(--text)]">
                                    {chat.externalContactId}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <Phone className="mt-0.5 size-3.5 shrink-0 text-[var(--text-subtle)]" />
                            <div className="min-w-0">
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-subtle)]">
                                    Phone
                                </p>
                                <p className="mt-0.5 break-words text-xs text-[var(--text)]">
                                    {chat.phone || 'Not captured yet'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-[var(--text-subtle)]" />
                            <div className="min-w-0">
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-subtle)]">
                                    First Contact
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--text)]">
                                    {chat.firstContact}
                                </p>
                            </div>
                        </div>
                    </div>
                </Card>
                <Card className="mt-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="flex items-center gap-1.5">
                                <p className="text-[12px] text-[var(--text-muted)]">Qualification</p>
                                <InfoHint
                                    content={chat.qualificationSummary.lastEvaluationReason}
                                    label="Qualification reason"
                                />
                            </div>
                            <p className="mt-1 text-2xl font-semibold text-[var(--text)]">
                                {qualificationScore}
                                <span className="text-xs font-medium text-[var(--text-subtle)]">
                                    /100
                                </span>
                            </p>
                        </div>
                        <Badge
                            tone={chat.qualificationStatus.tone}
                            className="border"
                            style={qualificationStyle(chat.qualificationStatus.status)}
                        >
                            {chat.qualificationStatus.label}
                        </Badge>
                    </div>
                    <Progress
                        value={qualificationScore}
                        className="mt-3 bg-[var(--surface-raised)]"
                        indicatorStyle={qualificationProgressStyle(chat.qualificationStatus.status)}
                    />
                    <div className="mt-3 flex items-center justify-between text-[12px]">
                        <span className="text-[var(--text-muted)]">Unlocked pillars</span>
                        <span className="font-medium text-[var(--text)]">
                            {chat.qualificationSummary.unlockedPillars} of 4
                        </span>
                    </div>
                </Card>
                <Card className="mt-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                            <p className="text-[12px] text-[var(--text-muted)]">
                                Qualification Summary
                            </p>
                            <InfoHint
                                content="Signals are extracted from customer messages and updated as evidence appears."
                                label="Qualification summary details"
                            />
                        </div>
                        <span className="text-[12px] text-[var(--text-subtle)]">
                            {chat.qualificationSummary.unlockedPillars}/4
                        </span>
                    </div>
                    <div className="mt-3 space-y-2.5">
                        {qualificationPillarMeta.map((pillar) => {
                            const item = chat.qualificationSummary[pillar.key]
                            const detail = item.value || item.evidence || 'Not captured yet.'

                            return (
                                <div
                                    key={pillar.key}
                                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <StateIcon state={item.state} />
                                            <p className="truncate text-xs font-semibold text-[var(--text)]">
                                                {pillar.label}
                                            </p>
                                        </div>
                                        <Badge tone={stateTone(item.state)}>
                                            {stateLabel(item.state)}
                                        </Badge>
                                    </div>
                                    <p className="mt-2 break-words text-[12px] leading-5 text-[var(--text-muted)]">
                                        {detail}
                                    </p>
                                    {item.value && item.evidence ? (
                                        <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--text-subtle)]">
                                            {item.evidence}
                                        </p>
                                    ) : null}
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </aside>
        </div>
    )
}
