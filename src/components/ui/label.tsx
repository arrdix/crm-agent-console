'use client'

import * as LabelPrimitive from '@radix-ui/react-label'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function Label({ className, ...props }: ComponentPropsWithoutRef<typeof LabelPrimitive.Root>) {
    return (
        <LabelPrimitive.Root
            data-slot="label"
            className={cn(
                'text-xs font-semibold text-[var(--text)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50',
                className,
            )}
            {...props}
        />
    )
}
