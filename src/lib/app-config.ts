function normalizeBaseUrl(value: string | undefined) {
    if (!value) {
        return ''
    }

    const trimmed = value.trim().replace(/\/+$/, '')

    if (!trimmed) {
        return ''
    }

    if (/^https?:\/\//.test(trimmed)) {
        return trimmed
    }

    return `https://${trimmed}`
}

export const APP_BASE_URL =
    normalizeBaseUrl(process.env.APP_BASE_URL) ||
    normalizeBaseUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeBaseUrl(process.env.VERCEL_URL)
