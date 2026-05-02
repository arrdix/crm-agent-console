import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

const alertVariants = cva('relative w-full rounded-md border px-3 py-2 text-sm', {
    variants: {
        variant: {
            default: 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-muted)]',
            success: 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]',
            destructive: 'border-[var(--error-soft)] bg-[var(--error-soft)] text-[var(--error)]',
            warning: 'border-[var(--warn-soft)] bg-[var(--warn-soft)] text-[var(--warn)]',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
})

export function Alert({
    className,
    variant,
    ...props
}: ComponentPropsWithoutRef<'div'> & VariantProps<typeof alertVariants>) {
    return <div data-slot="alert" role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
}

export function AlertTitle({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return <div data-slot="alert-title" className={cn('font-medium', className)} {...props} />
}

export function AlertDescription({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return <div data-slot="alert-description" className={cn('text-[12px]', className)} {...props} />
}
