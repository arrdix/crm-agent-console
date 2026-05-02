import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
    'inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded px-2 py-0.5 text-[12px] font-medium tracking-[0.02em]',
    {
        variants: {
            variant: {
                default: 'bg-[var(--accent-soft)] text-[var(--accent)]',
                secondary: 'bg-[var(--surface-raised)] text-[var(--text-muted)]',
                destructive: 'bg-[var(--error-soft)] text-[var(--error)]',
                outline: 'border border-[var(--border)] text-[var(--text-muted)]',
            },
            tone: {
                accent: 'bg-[var(--accent-soft)] text-[var(--accent)]',
                success: 'bg-[var(--success-soft)] text-[var(--success)]',
                warn: 'bg-[var(--warn-soft)] text-[var(--warn)]',
                error: 'bg-[var(--error-soft)] text-[var(--error)]',
                purple: 'bg-[var(--purple-soft)] text-[var(--purple)]',
                blue: 'bg-[var(--blue-soft)] text-[var(--blue)]',
                muted: 'bg-[var(--surface-raised)] text-[var(--text-muted)]',
            },
        },
        defaultVariants: {
            variant: 'default',
            tone: null,
        },
    },
)

type BadgeProps = ComponentPropsWithoutRef<'span'> & VariantProps<typeof badgeVariants>

export function Badge({ className, variant, tone = 'accent', ...props }: BadgeProps) {
    return (
        <span
            data-slot="badge"
            className={cn(badgeVariants({ variant, tone }), className)}
            {...props}
        />
    )
}

export { badgeVariants }
