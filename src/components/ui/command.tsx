'use client'

import { Command as CommandPrimitive } from 'cmdk'
import { Search } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Command({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive>) {
    return (
        <CommandPrimitive
            data-slot="command"
            className={cn(
                'flex size-full flex-col overflow-hidden rounded-md bg-[var(--popover)] text-[var(--popover-foreground)]',
                className,
            )}
            {...props}
        />
    )
}

export function CommandInput({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive.Input>) {
    return (
        <div
            data-slot="command-input-wrapper"
            className="flex h-9 items-center gap-2 border-b border-[var(--border)] px-3"
        >
            <Search className="size-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <CommandPrimitive.Input
                data-slot="command-input"
                className={cn(
                    'h-9 w-full min-w-0 bg-transparent py-2 text-xs text-[var(--text)] outline-none placeholder:text-[var(--text-subtle)] disabled:cursor-not-allowed disabled:opacity-50',
                    className,
                )}
                {...props}
            />
        </div>
    )
}

export function CommandList({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive.List>) {
    return (
        <CommandPrimitive.List
            data-slot="command-list"
            className={cn('max-h-72 overflow-y-auto overflow-x-hidden p-1', className)}
            {...props}
        />
    )
}

export function CommandEmpty({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>) {
    return (
        <CommandPrimitive.Empty
            data-slot="command-empty"
            className={cn('py-6 text-center text-xs text-[var(--text-muted)]', className)}
            {...props}
        />
    )
}

export function CommandGroup({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive.Group>) {
    return (
        <CommandPrimitive.Group
            data-slot="command-group"
            className={cn(
                'overflow-hidden p-1 text-[var(--text)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-[var(--text-muted)]',
                className,
            )}
            {...props}
        />
    )
}

export function CommandItem({
    className,
    ...props
}: ComponentPropsWithoutRef<typeof CommandPrimitive.Item>) {
    return (
        <CommandPrimitive.Item
            data-slot="command-item"
            className={cn(
                'relative flex cursor-pointer select-none items-center gap-2 rounded px-2 py-1.5 text-xs outline-none transition-colors data-[disabled=true]:pointer-events-none data-[selected=true]:bg-[var(--surface-raised)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0',
                className,
            )}
            {...props}
        />
    )
}

export const CommandSeparator = CommandPrimitive.Separator
