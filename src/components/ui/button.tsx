import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
    'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-medium tracking-normal outline-none transition-all hover:opacity-80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0',
    {
        variants: {
            variant: {
                default:
                    'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]',
                destructive:
                    'border border-[var(--destructive)]/20 bg-[var(--destructive)]/10 text-[var(--destructive)]',
                ghost: 'bg-transparent text-[color:var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]',
                icon: 'size-7 border border-[var(--border)] p-0 text-[color:var(--text-muted)] hover:bg-[var(--surface-hover)]',
                outline:
                    'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]',
                soft: 'bg-[var(--surface-raised)] text-[color:var(--text)] hover:bg-[var(--surface-hover)]',
            },
            size: {
                default: 'px-2.5 py-1.5',
                sm: 'h-8 px-2.5',
                lg: 'h-10 px-4 text-sm',
                icon: 'size-8 p-0',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
)

type ButtonProps = ComponentPropsWithoutRef<'button'> &
    VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    icon?: ReactNode
    loading?: boolean
}

export function Button({
    asChild = false,
    children,
    className,
    disabled,
    icon,
    loading = false,
    size,
    type = 'button',
    variant = 'default',
    ...props
}: ButtonProps) {
    const Comp = asChild ? Slot : 'button'
    const isDisabled = disabled || loading

    const buttonProps = asChild ? {} : { type, disabled: isDisabled }

    if (asChild) {
        return (
            <Comp
                data-slot="button"
                data-variant={variant}
                data-size={size ?? 'default'}
                aria-busy={loading || undefined}
                className={cn(buttonVariants({ variant, size }), className)}
                {...props}
            >
                {children}
            </Comp>
        )
    }

    return (
        <Comp
            data-slot="button"
            data-variant={variant}
            data-size={size ?? 'default'}
            aria-busy={loading || undefined}
            className={cn(buttonVariants({ variant, size }), className)}
            {...buttonProps}
            {...props}
        >
            {loading ? (
                <LoaderCircle className="size-3 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
                icon
            )}
            {children}
        </Comp>
    )
}

export { buttonVariants }
