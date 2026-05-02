import { ChevronDown } from 'lucide-react'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

export function NativeSelect({
    className,
    children,
    ...props
}: ComponentPropsWithoutRef<'select'>) {
    return (
        <div data-slot="native-select-wrapper" className="relative w-full">
            <select
                data-slot="native-select"
                className={cn(
                    'h-10 w-full min-w-0 appearance-none rounded-md border border-[var(--border)] bg-[var(--surface-raised)] py-1 pl-3 pr-9 text-sm font-medium text-[var(--text)] outline-none transition hover:border-[var(--border-strong)] focus-visible:border-[var(--accent-border)] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-50',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
            />
        </div>
    )
}

export function NativeSelectOption(props: ComponentPropsWithoutRef<'option'>) {
    return <option data-slot="native-select-option" {...props} />
}
