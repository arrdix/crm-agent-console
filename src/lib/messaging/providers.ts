import 'server-only'

import { setTelegramWebhook, sendTelegramDocument, sendTelegramMessage } from '@/lib/telegram'
import type { MessagingConnection, ProviderSendResult } from '@/lib/messaging/types'

function stringFromRecord(record: Record<string, unknown>, key: string) {
    const value = record[key]

    return typeof value === 'string' ? value : ''
}

function requireCredential(connection: MessagingConnection, key: string) {
    const value = stringFromRecord(connection.credentials, key)

    if (!value) {
        throw new Error(`Missing ${connection.platform} credential: ${key}.`)
    }

    return value
}

function requireExternalChatId(conversation: {
    externalChatId: string | null
    telegramUserId?: string | null
}) {
    const chatId = conversation.externalChatId || conversation.telegramUserId

    if (!chatId) {
        throw new Error('Conversation is missing an external chat id.')
    }

    return chatId
}

function requirePhone(conversation: { phone: string | null; externalContactId: string | null }) {
    const phone = conversation.phone || conversation.externalContactId

    if (!phone) {
        throw new Error('WhatsApp conversation is missing a phone number.')
    }

    return phone.replace(/\D/g, '')
}

function whatsappGatewayBaseUrl() {
    const baseUrl = process.env.WHATSAPP_GATEWAY_BASE_URL?.trim().replace(/\/+$/, '')

    if (!baseUrl) {
        throw new Error('WHATSAPP_GATEWAY_BASE_URL is not configured.')
    }

    return baseUrl
}

function whatsappGatewayApiKey() {
    const apiKey = process.env.WHATSAPP_GATEWAY_API_KEY?.trim()

    if (!apiKey) {
        throw new Error('WHATSAPP_GATEWAY_API_KEY is not configured.')
    }

    return apiKey
}

async function parseGatewayResponse(response: Response) {
    const text = await response.text()

    try {
        return text ? (JSON.parse(text) as Record<string, unknown>) : {}
    } catch {
        return { raw: text }
    }
}

async function whatsappJson(path: string, init: RequestInit) {
    const response = await fetch(`${whatsappGatewayBaseUrl()}${path}`, {
        ...init,
        headers: {
            'content-type': 'application/json',
            'x-api-key': whatsappGatewayApiKey(),
            ...init.headers,
        },
    })

    const body = await parseGatewayResponse(response)

    if (!response.ok) {
        throw new Error(
            `WhatsApp gateway ${path} failed with ${response.status}: ${JSON.stringify(body)}`,
        )
    }

    return body
}

export async function startTelegramConnection(input: {
    botToken: string
    webhookUrl: string
    webhookSecret: string
}) {
    return setTelegramWebhook(input.botToken, input.webhookUrl, input.webhookSecret)
}

export async function startWhatsAppSession(sessionId: string) {
    return whatsappJson('/sessions/start', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
    })
}

export async function getWhatsAppSessionStatus(sessionId: string) {
    try {
        return await whatsappJson(`/sessions/status/${encodeURIComponent(sessionId)}`, {
            method: 'GET',
        })
    } catch (error) {
        if (error instanceof Error && error.message.includes('"status":"not_found"')) {
            return { success: false, status: 'not_found', message: 'Session not found' }
        }

        throw error
    }
}

export async function logoutWhatsAppSession(sessionId: string) {
    return whatsappJson('/sessions/logout', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
    })
}

export async function sendProviderText(
    connection: MessagingConnection,
    conversation: {
        externalChatId: string | null
        externalContactId: string | null
        telegramUserId?: string | null
        phone: string | null
    },
    text: string,
): Promise<ProviderSendResult> {
    if (connection.platform === 'telegram') {
        const botToken = requireCredential(connection, 'botToken')
        const chatId = Number(requireExternalChatId(conversation))
        const sent = await sendTelegramMessage(botToken, chatId, text)

        if (!sent) {
            throw new Error('Telegram sendMessage returned false.')
        }

        return { status: 'sent' }
    }

    const sessionId = connection.externalId || stringFromRecord(connection.config, 'sessionId')
    const number = requirePhone(conversation)

    if (!sessionId) {
        throw new Error('WhatsApp connection is missing a session id.')
    }

    const metadata = await whatsappJson('/send-message', {
        method: 'POST',
        body: JSON.stringify({
            sessionId,
            number,
            message: text,
        }),
    })

    return { status: 'queued', metadata }
}

export async function sendProviderMedia(
    connection: MessagingConnection,
    conversation: {
        externalChatId: string | null
        externalContactId: string | null
        telegramUserId?: string | null
        phone: string | null
    },
    buffer: Buffer,
    filename: string,
    caption?: string,
): Promise<ProviderSendResult> {
    if (connection.platform === 'telegram') {
        const botToken = requireCredential(connection, 'botToken')
        const chatId = Number(requireExternalChatId(conversation))
        const sent = await sendTelegramDocument(botToken, chatId, buffer, filename, caption)

        if (!sent) {
            throw new Error('Telegram sendDocument returned false.')
        }

        return {
            status: 'sent',
            metadata: {
                generatedDocumentId: sent.messageId,
                telegramFileId: sent.fileId,
                telegramFileUniqueId: sent.fileUniqueId,
            },
        }
    }

    const sessionId = connection.externalId || stringFromRecord(connection.config, 'sessionId')
    const number = requirePhone(conversation)

    if (!sessionId) {
        throw new Error('WhatsApp connection is missing a session id.')
    }

    const body = new FormData()
    const file = new Blob([new Uint8Array(buffer)], { type: 'application/pdf' })

    body.append('sessionId', sessionId)
    body.append('number', number)
    body.append('media', file, filename)

    if (caption) {
        body.append('caption', caption)
    }

    const response = await fetch(`${whatsappGatewayBaseUrl()}/send-media`, {
        method: 'POST',
        headers: {
            'x-api-key': whatsappGatewayApiKey(),
        },
        body,
    })

    const metadata = await parseGatewayResponse(response)

    if (!response.ok) {
        throw new Error(
            `WhatsApp gateway /send-media failed with ${response.status}: ${JSON.stringify(metadata)}`,
        )
    }

    return { status: 'queued', metadata }
}
