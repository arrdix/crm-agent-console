'use client'

import { CircleHelp } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { useEffect, useState } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type InfoHintProps = {
    content: string
    label?: string
    className?: string
    side?: ComponentPropsWithoutRef<typeof TooltipContent>['side']
}

export function InfoHint({
    content,
    label = 'More information',
    className,
    side = 'top',
}: InfoHintProps) {
    const [mounted, setMounted] = useState(false)
    const trigger = (
        <button
            type="button"
            aria-label={label}
            title={content}
            className={cn(
                'inline-flex size-5 shrink-0 items-center justify-center rounded-md text-[var(--text-subtle)] outline-none transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-muted)] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)]',
                className,
            )}
        >
            <CircleHelp className="size-3.5" aria-hidden="true" />
        </button>
    )

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setMounted(true)
        }, 0)

        return () => {
            window.clearTimeout(timeout)
        }
    }, [])

    if (!mounted) {
        return trigger
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>{trigger}</TooltipTrigger>
            <TooltipContent side={side} className="max-w-64 leading-4">
                {content}
            </TooltipContent>
        </Tooltip>
    )
}
