'use client'

import { Check, Palette, Type } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { useTheme, type AccentColor, type ThemeFontFamily } from './theme-provider'

const ACCENT_OPTIONS: Array<{ value: AccentColor; label: string }> = [
    { value: '#ea3e70', label: 'Rose' },
    { value: '#fcff56', label: 'Lime' },
    { value: '#79e6d5', label: 'Mint' },
    { value: '#ffffff', label: 'White' },
    { value: '#ac24e9', label: 'Violet' },
]

const FONT_OPTIONS: Array<{ value: ThemeFontFamily; label: string; sampleClassName?: string }> = [
    { value: 'inter', label: 'Inter' },
    { value: 'plus-jakarta', label: 'Plus Jakarta Sans', sampleClassName: 'font-[Plus_Jakarta_Sans]' },
    { value: 'system', label: 'System UI' },
    { value: 'segoe', label: 'Segoe UI', sampleClassName: 'font-[Segoe_UI]' },
    { value: 'helvetica', label: 'Helvetica Neue', sampleClassName: 'font-[Helvetica_Neue]' },
]

export function ThemeSettingsPopover() {
    const { accentColor, fontFamily, setAccentColor, setFontFamily } = useTheme()

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="icon"
                    icon={<Palette className="size-3.5" />}
                    className="size-auto p-1.5"
                    aria-label="Theme settings"
                />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-2">
                <DropdownMenuLabel className="flex items-center gap-2 px-1.5">
                    <Palette className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
                    Theme
                </DropdownMenuLabel>
                <div className="px-1.5 py-2">
                    <div className="mb-2 text-[11px] font-medium uppercase tracking-normal text-[var(--text-muted)]">
                        Accent
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                        {ACCENT_OPTIONS.map((option) => {
                            const selected = option.value === accentColor

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-label={`${option.label} accent`}
                                    aria-pressed={selected}
                                    title={option.label}
                                    onClick={() => setAccentColor(option.value)}
                                    className={cn(
                                        'flex size-8 items-center justify-center rounded-md border outline-none transition hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)]',
                                        selected
                                            ? 'border-[var(--text)]'
                                            : 'border-[var(--border-strong)] hover:border-[var(--text-muted)]',
                                    )}
                                    style={{ backgroundColor: option.value }}
                                >
                                    {selected ? (
                                        <Check
                                            className={cn(
                                                'size-4',
                                                option.value === '#ffffff' || option.value === '#fcff56'
                                                    ? 'text-[#0c0c0c]'
                                                    : 'text-white',
                                            )}
                                            strokeWidth={2.5}
                                            aria-hidden="true"
                                        />
                                    ) : null}
                                </button>
                            )
                        })}
                    </div>
                </div>
                <DropdownMenuSeparator />
                <div className="px-1.5 py-2">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-normal text-[var(--text-muted)]">
                        <Type className="size-3" aria-hidden="true" />
                        Font
                    </div>
                    <div className="space-y-1">
                        {FONT_OPTIONS.map((option) => {
                            const selected = option.value === fontFamily

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setFontFamily(option.value)}
                                    className={cn(
                                        'flex h-8 w-full items-center justify-between rounded-md border px-2 text-left text-xs outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--accent-soft)]',
                                        selected
                                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                            : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)]',
                                        option.sampleClassName,
                                    )}
                                >
                                    <span className="truncate">{option.label}</span>
                                    {selected ? (
                                        <Check className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                                    ) : null}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
