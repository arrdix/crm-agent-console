'use client'

import Link from 'next/link'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { Inbox, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

const TOAST_DURATION_MS = 7000

type ToastInput = {
    title: string
    description?: string
    actionHref?: string
    actionLabel?: string
}

type ToastItem = ToastInput & {
    id: string
}

type ToastContextValue = {
    pushToast: (toast: ToastInput) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function trimToastDescription(description: string | undefined) {
    if (!description) {
        return undefined
    }

    return description.length > 120 ? `${description.slice(0, 117)}...` : description
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([])

    const dismissToast = useCallback((toastId: string) => {
        setToasts((current) => current.filter((toast) => toast.id !== toastId))
    }, [])

    const pushToast = useCallback(
        (toast: ToastInput) => {
            const id = crypto.randomUUID()

            setToasts((current) => [
                ...current.slice(-3),
                {
                    ...toast,
                    id,
                    description: trimToastDescription(toast.description),
                },
            ])

            window.setTimeout(() => {
                dismissToast(id)
            }, TOAST_DURATION_MS)
        },
        [dismissToast],
    )

    const value = useMemo(() => ({ pushToast }), [pushToast])

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                aria-live="polite"
                aria-atomic="false"
                className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
            >
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className="pointer-events-auto overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-[0_18px_48px_rgba(0,0,0,0.32)]"
                    >
                        <div className="flex gap-3 p-3">
                            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                                <Inbox className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-start gap-2">
                                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                                        {toast.title}
                                    </p>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        icon={<X className="size-3.5" />}
                                        className="size-6 shrink-0 rounded-md p-0 text-[var(--text-muted)]"
                                        aria-label="Dismiss notification"
                                        onClick={() => dismissToast(toast.id)}
                                    />
                                </div>
                                {toast.description ? (
                                    <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--text-muted)]">
                                        {toast.description}
                                    </p>
                                ) : null}
                                {toast.actionHref ? (
                                    <div className="mt-2 flex justify-end">
                                        <Link
                                            href={toast.actionHref}
                                            className="inline-flex h-7 items-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2 text-[12px] font-medium text-[var(--accent)] transition hover:bg-[var(--accent-strong)]"
                                        >
                                            {toast.actionLabel ?? 'Open'}
                                        </Link>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export function useToast() {
    const context = useContext(ToastContext)

    if (!context) {
        throw new Error('useToast must be used within ToastProvider.')
    }

    return context
}
