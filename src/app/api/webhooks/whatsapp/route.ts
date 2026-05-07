import { eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { z } from 'zod'
import { requireDb } from '@/db/require-db'
import { organizations } from '@/db/schema'
import { recordIncomingMessage } from '@/lib/ai/pipeline'
import {
    AGENT_REPLY_DEBOUNCE_MS,
    enqueueMessageReplyJob,
    findReusablePendingMessageReplyPipelineRunId,
} from '@/lib/ai/reply-debounce'
import {
    loadPipelineRun,
    recordCompletedStep,
    recordRunningStep,
    startPipelineRun,
} from '@/lib/ai/pipeline-trace'
import { findWhatsAppConnectionBySessionId } from '@/lib/messaging/connections'
import { publishMessageNotification, publishTraceRunNotification } from '@/lib/pusher'
import type { PipelineTraceRunView } from '@/lib/pipeline-traces'

export const runtime = 'nodejs'

const whatsappInboundSchema = z.object({
    event: z.literal('whatsapp.message.received'),
    sessionId: z.string().min(1),
    messageId: z.string().min(1),
    from: z.string().min(1),
    phone: z.string().min(1).nullable().optional(),
    pushName: z.string().nullable().optional(),
    text: z.string().nullable().optional(),
    messageType: z.string().min(1).default('text'),
    timestamp: z.number().optional(),
    isGroup: z.boolean().default(false),
    rawRemoteJid: z.string().nullable().optional(),
})

function errorCode(error: unknown) {
    if (error && typeof error === 'object' && 'code' in error) {
        return error.code
    }

    return null
}

function isDatabaseConnectivityError(error: unknown): boolean {
    const code = errorCode(error)

    if (code === 'ETIMEDOUT' || code === 'ECONNRESET' || code === 'CONNECT_TIMEOUT') {
        return true
    }

    if (error && typeof error === 'object' && 'cause' in error) {
        return isDatabaseConnectivityError(error.cause)
    }

    return false
}

function displayName(pushName: string | null | undefined, phone: string | null) {
    const trimmed = pushName?.trim()

    if (trimmed && trimmed.toLowerCase() !== 'unknown') {
        return trimmed
    }

    return phone
}

function leadLabel(name: string | null, phone: string | null, contactId: string) {
    return name?.trim() || phone?.trim() || `WhatsApp ${contactId}`
}

export async function POST(request: NextRequest) {
    try {
        const expectedSecret = process.env.WHATSAPP_INBOUND_WEBHOOK_SECRET?.trim()

        if (expectedSecret && request.headers.get('x-webhook-secret') !== expectedSecret) {
            return Response.json(
                { ok: false, error: 'Invalid WhatsApp webhook secret.' },
                { status: 401 },
            )
        }

        const payload = whatsappInboundSchema.parse(await request.json())

        console.log('Received WhatsApp webhook payload', payload)

        if (payload.isGroup) {
            return Response.json({ ok: true, ignored: true, reason: 'group_message' })
        }

        const text = payload.text?.trim()

        if (!text) {
            return Response.json({ ok: true, ignored: true, reason: 'empty_text' })
        }

        const connection = await findWhatsAppConnectionBySessionId(payload.sessionId)

        if (!connection) {
            return Response.json(
                { ok: false, error: 'WhatsApp session is not connected to an organization.' },
                { status: 404 },
            )
        }

        const db = requireDb()
        const [organization] = await db
            .select()
            .from(organizations)
            .where(eq(organizations.id, connection.organizationId))
            .limit(1)

        if (!organization) {
            return Response.json({ ok: false, error: 'Organization not found.' }, { status: 404 })
        }

        if (!organization.isAgentOnline) {
            return Response.json({ ok: true, ignored: true, agentOnline: false })
        }

        const externalContactId = payload.from
        const externalChatId = payload.rawRemoteJid || payload.from
        const phone = payload.phone?.trim() || payload.from.split('@')[0] || null
        const occurredAt = payload.timestamp ? new Date(payload.timestamp * 1000) : new Date()
        const recorded = await recordIncomingMessage({
            organization,
            platform: 'whatsapp',
            externalMessageId: `${payload.sessionId}:${payload.messageId}`,
            externalContactId,
            externalChatId,
            displayName: displayName(payload.pushName, phone),
            phone,
            messageText: text,
            messageType: payload.messageType,
            occurredAt,
            providerMetadata: payload,
        })

        if (!recorded.wasNewMessage) {
            return Response.json({ ok: true, duplicate: true })
        }

        const reusablePipelineRunId = await findReusablePendingMessageReplyPipelineRunId({
            organizationId: organization.id,
            platform: 'whatsapp',
            externalContactId,
            externalChatId,
        })
        const inputSummary = 'Inbound WhatsApp message received; waiting for nearby follow-ups.'
        const traceRun =
            (await loadPipelineRun({
                id: reusablePipelineRunId,
                organizationId: organization.id,
                leadId: recorded.leadId,
            })) ??
            (await startPipelineRun({
                organizationId: organization.id,
                leadId: recorded.leadId,
                trigger: 'message_reply',
                inputSummary,
            }))

        await recordCompletedStep(traceRun, 'message_received', {
            startedAt: new Date(recorded.notification.createdAt),
            completedAt: new Date(recorded.notification.createdAt),
            metadata: {
                messageCount: 1,
                characterCount: text.length,
                platform: 'whatsapp',
                externalContactId,
            },
        })

        if (!reusablePipelineRunId) {
            await recordRunningStep(traceRun, 'debounce_wait', {
                startedAt: new Date(recorded.notification.createdAt),
                metadata: {
                    configuredWaitMs: AGENT_REPLY_DEBOUNCE_MS,
                },
            })
        }

        const enqueuedJob = await enqueueMessageReplyJob({
            organizationId: organization.id,
            leadId: recorded.leadId,
            pipelineRunId: traceRun?.id ?? null,
            platform: 'whatsapp',
            externalContactId,
            externalChatId,
        })

        const traceNotification: PipelineTraceRunView | null =
            traceRun && enqueuedJob.pipelineRunId === traceRun.id && !reusablePipelineRunId
                ? {
                      id: traceRun.id,
                      leadId: recorded.leadId,
                      leadName: leadLabel(recorded.notification.leadName, phone, externalContactId),
                      trigger: 'message_reply',
                      status: 'running',
                      durationMs: null,
                      inputSummary,
                      outputSummary: null,
                      errorSummary: null,
                      startedAt: traceRun.startedAt.toISOString(),
                      completedAt: null,
                      steps: [],
                  }
                : null

        await Promise.all([
            publishMessageNotification(organization.id, recorded.notification).catch((error) => {
                console.error('Failed to publish message notification', error)
            }),
            traceNotification
                ? publishTraceRunNotification(organization.id, traceNotification).catch((error) => {
                      console.error('Failed to publish trace notification', error)
                  })
                : Promise.resolve(),
        ])

        return Response.json({ ok: true, queued: true })
    } catch (error) {
        console.error('WhatsApp webhook failed', error)

        if (isDatabaseConnectivityError(error)) {
            return Response.json(
                {
                    ok: false,
                    error: 'Database connection is temporarily unavailable.',
                },
                { status: 503 },
            )
        }

        return Response.json(
            {
                ok: false,
                error: 'WhatsApp webhook failed.',
            },
            { status: 500 },
        )
    }
}
