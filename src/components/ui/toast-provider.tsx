'use client'

import Link from 'next/link'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { Inbox, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const TOAST_DURATION_MS = 7000
const TOAST_EXIT_ANIMATION_MS = 320

type ToastInput = {
    title: string
    description?: string
    actionHref?: string
}

type ToastItem = ToastInput & {
    id: string
    exiting: boolean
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
        setToasts((current) =>
            current.map((toast) => (toast.id === toastId ? { ...toast, exiting: true } : toast)),
        )

        window.setTimeout(() => {
            setToasts((current) => current.filter((toast) => toast.id !== toastId))
        }, TOAST_EXIT_ANIMATION_MS)
    }, [])

    const pushToast = useCallback(
        (toast: ToastInput) => {
            const id = crypto.randomUUID()

            setToasts((current) => [
                ...current.slice(-3),
                {
                    ...toast,
                    id,
                    exiting: false,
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
                        className={cn(
                            'toast-swing-in pointer-events-auto relative overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] shadow-[0_18px_48px_rgba(0,0,0,0.32)]',
                            toast.exiting && 'toast-swing-out',
                        )}
                    >
                        {toast.actionHref ? (
                            <Link
                                href={toast.actionHref}
                                aria-label={`Open inbox for ${toast.title}`}
                                className="block text-left outline-none transition hover:bg-[var(--surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                                onClick={() => dismissToast(toast.id)}
                            >
                                <div className="flex gap-3 p-3 pr-11">
                                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                                        <Inbox className="size-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[13px] font-semibold">
                                            {toast.title}
                                        </p>
                                        {toast.description ? (
                                            <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--text-muted)]">
                                                {toast.description}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                            </Link>
                        ) : (
                            <div className="flex gap-3 p-3 pr-11">
                                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
                                    <Inbox className="size-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold">{toast.title}</p>
                                    {toast.description ? (
                                        <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-[var(--text-muted)]">
                                            {toast.description}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            icon={<X className="size-3.5" />}
                            className="absolute right-3 top-3 size-6 rounded-md p-0 text-[var(--text-muted)]"
                            aria-label="Dismiss notification"
                            onClick={() => dismissToast(toast.id)}
                        />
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
