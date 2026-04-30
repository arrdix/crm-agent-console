import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

type ButtonVariant = 'default' | 'ghost' | 'icon' | 'soft'

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
    icon?: ReactNode
    loading?: boolean
    variant?: ButtonVariant
}

const variantClass: Record<ButtonVariant, string> = {
    default: 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]',
    ghost: 'bg-transparent text-[color:var(--text-muted)]',
    icon: 'size-7 border border-[var(--border)] p-0 text-[color:var(--text-muted)]',
    soft: 'bg-[var(--surface-raised)] text-[color:var(--text)]',
}

export function Button({
    children,
    className,
    disabled,
    icon,
    loading = false,
    style,
    type = 'button',
    variant = 'default',
    ...props
}: ButtonProps) {
    const isDisabled = disabled || loading
    const buttonStyle = {
        ...style,
    } as CSSProperties

    return (
        <button
            type={type}
            disabled={isDisabled}
            aria-busy={loading || undefined}
            style={buttonStyle}
            className={cn(
                'inline-flex text-xs items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium tracking-normal transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:opacity-60',
                variantClass[variant],
                className,
            )}
            {...props}
        >
            {loading ? (
                <LoaderCircle className="size-3 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
                icon
            )}
            {children}
        </button>
    )
}
