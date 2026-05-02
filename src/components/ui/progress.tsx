'use client'

import * as ProgressPrimitive from '@radix-ui/react-progress'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Progress({
    className,
    value,
    indicatorClassName,
    ...props
}: ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & { indicatorClassName?: string }) {
    return (
        <ProgressPrimitive.Root
            data-slot="progress"
            className={cn('relative h-2 w-full overflow-hidden rounded-full bg-[var(--border)]', className)}
            value={value}
            {...props}
        >
            <ProgressPrimitive.Indicator
                data-slot="progress-indicator"
                className={cn('h-full w-full flex-1 bg-[var(--accent)] transition-transform', indicatorClassName)}
                style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
            />
        </ProgressPrimitive.Root>
    )
}
