'use client'

import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function ToggleGroup({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>) {
    return (
        <ToggleGroupPrimitive.Root
            data-slot="toggle-group"
            className={cn('flex items-center gap-2', className)}
            {...props}
        />
    )
}

export function ToggleGroupItem({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item>) {
    return (
        <ToggleGroupPrimitive.Item
            data-slot="toggle-group-item"
            className={cn(
                'inline-flex h-10 flex-1 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm text-[var(--text-muted)] transition hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] data-[state=on]:border-[var(--accent-border)] data-[state=on]:bg-[var(--accent-soft)] data-[state=on]:text-[var(--accent)] disabled:pointer-events-none disabled:opacity-50',
                className,
            )}
            {...props}
        />
    )
}
