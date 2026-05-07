'use client'

import { useEffect, useRef } from 'react'
import Pusher from 'pusher-js'
import { useToast } from '@/components/ui/toast-provider'

const FALLBACK_POLL_INTERVAL_MS = 30000
const PUSHER_NEW_MESSAGE_EVENT = 'message:new'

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
    return notification.leadName?.trim() || 'New messaging lead'
}

function parseNotification(value: unknown): MessageNotification | null {
    if (!value || typeof value !== 'object') {
        return null
    }

    const notification = value as Partial<MessageNotification>

    if (
        typeof notification.id !== 'string' ||
        typeof notification.preview !== 'string' ||
        typeof notification.createdAt !== 'string' ||
        (notification.leadName !== null &&
            notification.leadName !== undefined &&
            typeof notification.leadName !== 'string')
    ) {
        return null
    }

    return {
        id: notification.id,
        leadName: notification.leadName ?? null,
        preview: notification.preview,
        createdAt: notification.createdAt,
    }
}

export function MessageNotificationWatcher({ organizationId }: { organizationId: string }) {
    const { pushToast } = useToast()
    const cursorRef = useRef<string | null>(null)
    const pollingRef = useRef(false)

    useEffect(() => {
        let active = true
        let timeoutId: number | null = null
        let fallbackPolling = false
        const controller = new AbortController()
        const seenNotificationIds = new Set<string>()

        cursorRef.current = null

        function showNotification(notification: MessageNotification) {
            if (seenNotificationIds.has(notification.id)) {
                return
            }

            seenNotificationIds.add(notification.id)
            pushToast({
                title: titleForNotification(notification),
                description: notification.preview,
                actionHref: '/inbox',
            })
        }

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
                    showNotification(notification)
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
            if (!active || !fallbackPolling) {
                return
            }

            if (timeoutId) {
                window.clearTimeout(timeoutId)
            }

            timeoutId = window.setTimeout(poll, FALLBACK_POLL_INTERVAL_MS)
        }

        function stopPollingFallback() {
            fallbackPolling = false

            if (timeoutId) {
                window.clearTimeout(timeoutId)
                timeoutId = null
            }
        }

        function startPollingFallback() {
            if (!active || fallbackPolling) {
                return
            }

            fallbackPolling = true
            void poll()
        }

        function pollWhenVisible() {
            if (!fallbackPolling) {
                return
            }

            if (document.visibilityState === 'visible') {
                if (timeoutId) {
                    window.clearTimeout(timeoutId)
                    timeoutId = null
                }

                void poll()
            }
        }

        const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY
        const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER
        const pusher = pusherKey && pusherCluster
            ? new Pusher(pusherKey, {
                  cluster: pusherCluster,
                  channelAuthorization: {
                      endpoint: '/api/pusher/auth',
                      transport: 'ajax',
                  },
              })
            : null

        if (pusher) {
            const channelName = `private-org-${organizationId}`
            const channel = pusher.subscribe(channelName)

            pusher.connection.bind('connected', stopPollingFallback)
            pusher.connection.bind('error', startPollingFallback)
            pusher.connection.bind('failed', startPollingFallback)
            pusher.connection.bind('unavailable', startPollingFallback)

            channel.bind(PUSHER_NEW_MESSAGE_EVENT, (value: unknown) => {
                const notification = parseNotification(value)

                if (notification) {
                    cursorRef.current = `${notification.createdAt}|${notification.id}`
                    showNotification(notification)
                }
            })
            channel.bind('pusher:subscription_error', startPollingFallback)
        } else {
            startPollingFallback()
        }

        document.addEventListener('visibilitychange', pollWhenVisible)

        return () => {
            active = false
            controller.abort()
            document.removeEventListener('visibilitychange', pollWhenVisible)
            pusher?.unsubscribe(`private-org-${organizationId}`)
            pusher?.disconnect()

            if (timeoutId) {
                window.clearTimeout(timeoutId)
            }
        }
    }, [organizationId, pushToast])

    return null
}
