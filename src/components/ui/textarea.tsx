import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Textarea({ className, ...props }: ComponentPropsWithoutRef<'textarea'>) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                'min-h-24 w-full resize-none rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs text-[var(--text)] outline-none transition placeholder:text-[var(--text-subtle)] hover:border-[var(--border-strong)] focus-visible:border-[var(--accent-border)] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--error)] aria-invalid:ring-[var(--error-soft)]',
                className,
            )}
            {...props}
        />
    )
}
