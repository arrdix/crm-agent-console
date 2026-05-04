'use client'

import * as ProgressPrimitive from '@radix-ui/react-progress'
import type { ComponentPropsWithoutRef, CSSProperties } from 'react'
import { cn } from '@/lib/utils'

export function Progress({
    className,
    value,
    indicatorClassName,
    indicatorStyle,
    ...props
}: ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    indicatorClassName?: string
    indicatorStyle?: CSSProperties
}) {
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
                style={{ ...indicatorStyle, transform: `translateX(-${100 - (value ?? 0)}%)` }}
            />
        </ProgressPrimitive.Root>
    )
}
