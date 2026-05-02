import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, type, ...props }: ComponentPropsWithoutRef<'input'>) {
    return (
        <input
            data-slot="input"
            type={type}
            className={cn(
                'h-10 w-full min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text)] outline-none transition file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[var(--text-subtle)] hover:border-[var(--border-strong)] focus-visible:border-[var(--accent-border)] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--error)] aria-invalid:ring-[var(--error-soft)]',
                className,
            )}
            {...props}
        />
    )
}
