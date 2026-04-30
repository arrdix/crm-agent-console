'use client'

import { Bot, CheckCheck, Lock, MoreHorizontal, Paperclip, Send, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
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
    phone: string
    intent: string
    tone: 'accent' | 'success' | 'warn' | 'error' | 'purple' | 'blue' | 'muted'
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

export function InboxView({ conversations }: InboxViewProps) {
    const [selectedChatId, setSelectedChatId] = useState<string | null>(
        conversations[0]?.id ?? null,
    )
    const chat =
        conversations.find((conversation) => conversation.id === selectedChatId) ?? conversations[0]
    const clientInitials = chat ? getInitials(chat.name) : ''

    if (!chat) {
        return (
            <div className="flex h-full items-center justify-center bg-[var(--app-bg)] p-6">
                <EmptyState
                    title="No conversations yet"
                    description="New Telegram leads will appear here after the webhook stores messages in the database."
                />
            </div>
        )
    }

    return (
        <div className="flex h-full min-h-0 overflow-hidden">
            <aside className="relative z-20 flex w-[300px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--app-bg)]">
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
                                <Badge tone={item.tone}>{item.intent}</Badge>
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
                        <p className="text-[12px] text-[var(--text-muted)]">{chat.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge tone={chat.tone}>{chat.intent}</Badge>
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
                            description="This lead exists, but no stored messages were found for the selected conversation."
                        />
                    ) : null}
                    {chat.messages.map((message) => {
                        const isAi = message.role === 'ai'
                        const isClient = message.role === 'user'
                        return (
                            <div
                                key={message.id}
                                className={cn('flex gap-3', isClient ? 'justify-start' : 'justify-end')}
                            >
                                {isClient ? (
                                    <span
                                        aria-label={chat.name}
                                        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[10px] font-semibold text-[var(--accent)]"
                                    >
                                        {clientInitials}
                                    </span>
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
                            <input
                                className="flex-1 bg-transparent text-xs text-[var(--text-muted)] outline-none placeholder:text-[var(--text-subtle)]"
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

            <aside className="relative z-0 min-h-0 w-[325px] shrink-0 overflow-y-auto border-l border-[var(--border)] bg-[var(--app-bg)] p-4">
                <Card className="p-4">
                    <p className="text-[12px] text-[var(--text-muted)]">Latest Message</p>
                    <p className="mt-2 text-xs leading-5 text-[var(--text)]">{chat.summary}</p>
                </Card>
                <Card className="mt-3 p-4">
                    <p className="text-[12px] text-[var(--text-muted)]">Next Best Action</p>
                    <Button onClick={actionLog} className="mt-3 w-full">
                        Qualify & book demo
                    </Button>
                </Card>
                <Card className="mt-3 p-4">
                    <p className="text-[12px] text-[var(--text-muted)]">Reply Mode</p>
                    <p className="mt-2 text-[12px] leading-5 text-[var(--text-muted)]">
                        Read-only. Manual replies and realtime updates are reserved for the next
                        pass.
                    </p>
                </Card>
            </aside>
        </div>
    )
}
