import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Skeleton({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return (
        <div
            data-slot="skeleton"
            className={cn('animate-pulse rounded-md bg-[var(--surface-raised)]', className)}
            {...props}
        />
    )
}
