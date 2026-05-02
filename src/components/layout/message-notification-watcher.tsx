'use client'

import { useEffect, useRef } from 'react'
import { useToast } from '@/components/ui/toast-provider'

const POLL_INTERVAL_MS = 5000

type MessageNotification = {
    id: string
    leadName: string | null
    preview: string
    createdAt: string
}

type NotificationResponse =
    | {
          ok: true
          cursor: string
          notifications: MessageNotification[]
      }
    | {
          ok: false
          error: string
      }

function titleForNotification(notification: MessageNotification) {
    return notification.leadName?.trim() || 'New Telegram lead'
}

export function MessageNotificationWatcher({ organizationId }: { organizationId: string }) {
    const { pushToast } = useToast()
    const cursorRef = useRef<string | null>(null)
    const pollingRef = useRef(false)

    useEffect(() => {
        let active = true
        let timeoutId: number | null = null
        const controller = new AbortController()

        cursorRef.current = null

        async function poll() {
            if (!active || pollingRef.current || document.visibilityState === 'hidden') {
                scheduleNextPoll()
                return
            }

            pollingRef.current = true

            try {
                const params = new URLSearchParams()

                if (cursorRef.current) {
                    params.set('cursor', cursorRef.current)
                }

                const response = await fetch(`/api/messages/notifications?${params.toString()}`, {
                    cache: 'no-store',
                    signal: controller.signal,
                })

                if (!response.ok) {
                    return
                }

                const payload = (await response.json()) as NotificationResponse

                if (!payload.ok) {
                    return
                }

                cursorRef.current = payload.cursor

                for (const notification of payload.notifications) {
                    pushToast({
                        title: titleForNotification(notification),
                        description: notification.preview,
                        actionHref: '/inbox',
                        actionLabel: 'Open inbox',
                    })
                }
            } catch (error) {
                if (!(error instanceof DOMException && error.name === 'AbortError')) {
                    console.error('Message notification polling failed', error)
                }
            } finally {
                pollingRef.current = false
                scheduleNextPoll()
            }
        }

        function scheduleNextPoll() {
            if (!active) {
                return
            }

            if (timeoutId) {
                window.clearTimeout(timeoutId)
            }

            timeoutId = window.setTimeout(poll, POLL_INTERVAL_MS)
        }

        function pollWhenVisible() {
            if (document.visibilityState === 'visible') {
                if (timeoutId) {
                    window.clearTimeout(timeoutId)
                    timeoutId = null
                }

                void poll()
            }
        }

        void poll()
        document.addEventListener('visibilitychange', pollWhenVisible)

        return () => {
            active = false
            controller.abort()
            document.removeEventListener('visibilitychange', pollWhenVisible)

            if (timeoutId) {
                window.clearTimeout(timeoutId)
            }
        }
    }, [organizationId, pushToast])

    return null
}
