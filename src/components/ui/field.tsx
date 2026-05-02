import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Field({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return <div data-slot="field" className={cn('space-y-1.5', className)} {...props} />
}

export function FieldLabel({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return (
        <div
            data-slot="field-label"
            className={cn('flex items-end justify-between gap-4', className)}
            {...props}
        />
    )
}

export function FieldDescription({ className, ...props }: ComponentPropsWithoutRef<'p'>) {
    return (
        <p
            data-slot="field-description"
            className={cn('text-right text-[12px] text-[var(--text-muted)]', className)}
            {...props}
        />
    )
}

export function FieldError({ className, ...props }: ComponentPropsWithoutRef<'p'>) {
    return (
        <p
            data-slot="field-error"
            className={cn('text-[12px] text-[var(--error)]', className)}
            {...props}
        />
    )
}
