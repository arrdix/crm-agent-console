'use client'

import * as SheetPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export const Sheet = SheetPrimitive.Root
export const SheetTrigger = SheetPrimitive.Trigger
export const SheetClose = SheetPrimitive.Close
export const SheetPortal = SheetPrimitive.Portal

export function SheetOverlay({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>) {
    return (
        <SheetPrimitive.Overlay
            data-slot="sheet-overlay"
            className={cn('fixed inset-0 z-50 bg-black/45', className)}
            {...props}
        />
    )
}

export function SheetContent({
    className,
    children,
    side = 'right',
    ...props
}: ComponentPropsWithoutRef<typeof SheetPrimitive.Content> & {
    side?: 'top' | 'right' | 'bottom' | 'left'
}) {
    return (
        <SheetPrimitive.Portal>
            <SheetOverlay />
            <SheetPrimitive.Content
                data-slot="sheet-content"
                className={cn(
                    'fixed z-50 flex flex-col gap-4 border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_18px_48px_rgba(0,0,0,0.28)]',
                    side === 'right' && 'inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm',
                    side === 'left' && 'inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm',
                    side === 'top' && 'inset-x-0 top-0 h-auto border-b',
                    side === 'bottom' && 'inset-x-0 bottom-0 h-auto border-t',
                    className,
                )}
                {...props}
            >
                {children}
                <SheetPrimitive.Close className="absolute right-4 top-4 rounded-sm text-[var(--text-muted)] opacity-70 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)]">
                    <X className="size-4" />
                    <span className="sr-only">Close</span>
                </SheetPrimitive.Close>
            </SheetPrimitive.Content>
        </SheetPrimitive.Portal>
    )
}

export function SheetHeader({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
    return <div data-slot="sheet-header" className={cn('grid gap-1.5', className)} {...props} />
}

export function SheetTitle({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof SheetPrimitive.Title>) {
    return (
        <SheetPrimitive.Title
            data-slot="sheet-title"
            className={cn('text-sm font-semibold text-[var(--text)]', className)}
            {...props}
        />
    )
}

export function SheetDescription({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof SheetPrimitive.Description>) {
    return (
        <SheetPrimitive.Description
            data-slot="sheet-description"
            className={cn('text-[12px] text-[var(--text-muted)]', className)}
            {...props}
        />
    )
}
