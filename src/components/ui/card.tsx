import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { cn } from '@/lib/utils'

type CardProps<T extends ElementType = 'div'> = ComponentPropsWithoutRef<T> & {
    as?: T
}

export function Card<T extends ElementType = 'div'>({ as, className, ...props }: CardProps<T>) {
    const Comp = as ?? 'div'
    return (
        <Comp
            data-slot="card"
            className={cn(
                'rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.04)]',
                className,
            )}
            {...props}
        />
    )
}

export function CardHeader({ className, ...props }: CardProps) {
    return <div data-slot="card-header" className={cn('grid gap-1.5 p-5', className)} {...props} />
}

export function CardTitle({ className, ...props }: CardProps) {
    return (
        <div
            data-slot="card-title"
            className={cn('text-sm font-semibold leading-none text-[var(--text)]', className)}
            {...props}
        />
    )
}

export function CardDescription({ className, ...props }: CardProps) {
    return (
        <div
            data-slot="card-description"
            className={cn('text-[12px] text-[var(--text-muted)]', className)}
            {...props}
        />
    )
}

export function CardContent({ className, ...props }: CardProps) {
    return <div data-slot="card-content" className={cn('p-5 pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }: CardProps) {
    return (
        <div
            data-slot="card-footer"
            className={cn('flex items-center gap-2 p-5 pt-0', className)}
            {...props}
        />
    )
}
