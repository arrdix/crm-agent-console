'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ThemeMode = 'dark'
export type AccentColor = '#ea3e70' | '#fcff56' | '#79e6d5' | '#ffffff' | '#ac24e9'
export type ThemeFontFamily = 'inter' | 'plus-jakarta' | 'system' | 'segoe' | 'helvetica'

type ThemeContextValue = {
    theme: ThemeMode
    accentColor: AccentColor
    fontFamily: ThemeFontFamily
    setTheme: (theme: ThemeMode) => void
    toggleTheme: () => void
    setAccentColor: (accentColor: AccentColor) => void
    setFontFamily: (fontFamily: ThemeFontFamily) => void
}

const STORAGE_KEY = 'aura-theme'
const ACCENT_STORAGE_KEY = 'aura-accent-color'
const FONT_STORAGE_KEY = 'aura-font-family'
const DARK_THEME = 'dark' as const
const DEFAULT_ACCENT_COLOR = '#fcff56' as const
const DEFAULT_FONT_FAMILY = 'inter' as const
const ACCENT_COLORS = ['#ea3e70', '#fcff56', '#79e6d5', '#ffffff', '#ac24e9'] as const
const FONT_FAMILIES = ['inter', 'plus-jakarta', 'system', 'segoe', 'helvetica'] as const
const FONT_STACKS: Record<ThemeFontFamily, string> = {
    inter: "Inter, ui-sans-serif, system-ui, sans-serif",
    'plus-jakarta': "'Plus Jakarta Sans', Inter, ui-sans-serif, system-ui, sans-serif",
    system: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    segoe: "'Segoe UI', Inter, ui-sans-serif, system-ui, sans-serif",
    helvetica: "'Helvetica Neue', Arial, Inter, ui-sans-serif, system-ui, sans-serif",
}
const ThemeContext = createContext<ThemeContextValue | null>(null)

function isAccentColor(value: string | null): value is AccentColor {
    return ACCENT_COLORS.includes(value as AccentColor)
}

function isThemeFontFamily(value: string | null): value is ThemeFontFamily {
    return FONT_FAMILIES.includes(value as ThemeFontFamily)
}

function hexToRgb(hex: AccentColor) {
    const normalized = hex.replace('#', '')
    const value = Number.parseInt(normalized, 16)

    return {
        r: (value >> 16) & 255,
        g: (value >> 8) & 255,
        b: value & 255,
    }
}

function accentContrastFor(hex: AccentColor) {
    const { r, g, b } = hexToRgb(hex)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    return luminance > 0.62 ? '#0c0c0c' : '#ffffff'
}

function applyTheme(theme: ThemeMode) {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
}

function applyAccentColor(accentColor: AccentColor) {
    const { r, g, b } = hexToRgb(accentColor)
    const root = document.documentElement

    root.style.setProperty('--accent', accentColor)
    root.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.08)`)
    root.style.setProperty('--accent-border', `rgba(${r}, ${g}, ${b}, 0.2)`)
    root.style.setProperty('--accent-strong', `rgba(${r}, ${g}, ${b}, 0.16)`)
    root.style.setProperty('--accent-contrast', accentContrastFor(accentColor))
    root.style.setProperty('--selection-bg', `rgba(${r}, ${g}, ${b}, 0.22)`)
    root.style.setProperty('--ring', accentColor)
    root.style.setProperty('--primary', accentColor)
    root.style.setProperty('--primary-foreground', accentContrastFor(accentColor))
}

function applyFontFamily(fontFamily: ThemeFontFamily) {
    document.documentElement.style.setProperty('--app-font-family', FONT_STACKS[fontFamily])
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = DARK_THEME
    const [accentColor, setAccentColorState] = useState<AccentColor>(DEFAULT_ACCENT_COLOR)
    const [fontFamily, setFontFamilyState] = useState<ThemeFontFamily>(DEFAULT_FONT_FAMILY)

    useEffect(() => {
        applyTheme(theme)
        window.localStorage.removeItem(STORAGE_KEY)

        const storedAccentColor = window.localStorage.getItem(ACCENT_STORAGE_KEY)
        const storedFontFamily = window.localStorage.getItem(FONT_STORAGE_KEY)

        const nextAccentColor = isAccentColor(storedAccentColor)
            ? storedAccentColor
            : DEFAULT_ACCENT_COLOR

        const nextFontFamily = isThemeFontFamily(storedFontFamily)
            ? storedFontFamily
            : DEFAULT_FONT_FAMILY

        applyAccentColor(nextAccentColor)
        applyFontFamily(nextFontFamily)

        window.queueMicrotask(() => {
            setAccentColorState(nextAccentColor)
            setFontFamilyState(nextFontFamily)
        })
    }, [theme])

    const setTheme = useCallback((nextTheme: ThemeMode = DARK_THEME) => {
        applyTheme(nextTheme)
        window.localStorage.removeItem(STORAGE_KEY)
    }, [])

    const setAccentColor = useCallback((nextAccentColor: AccentColor) => {
        setAccentColorState(nextAccentColor)
        applyAccentColor(nextAccentColor)
        window.localStorage.setItem(ACCENT_STORAGE_KEY, nextAccentColor)
    }, [])

    const setFontFamily = useCallback((nextFontFamily: ThemeFontFamily) => {
        setFontFamilyState(nextFontFamily)
        applyFontFamily(nextFontFamily)
        window.localStorage.setItem(FONT_STORAGE_KEY, nextFontFamily)
    }, [])

    const value = useMemo<ThemeContextValue>(
        () => ({
            theme,
            accentColor,
            fontFamily,
            setTheme,
            toggleTheme: () => setTheme(),
            setAccentColor,
            setFontFamily,
        }),
        [accentColor, fontFamily, setAccentColor, setFontFamily, setTheme, theme],
    )

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
    const context = useContext(ThemeContext)

    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider')
    }

    return context
}
