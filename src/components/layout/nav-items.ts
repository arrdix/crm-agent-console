import type { LucideIcon } from 'lucide-react'
import { Activity, Bot, Database, FileText, LayoutDashboard, MessageSquare, PlugZap, Users } from 'lucide-react'

export type DashboardNavItem = {
    href: string
    label: string
    description: string
    icon: LucideIcon
    badge?: number
    badgeLabel?: string
}

export const dashboardNavItems: DashboardNavItem[] = [
    { href: '/dashboard', label: 'Dashboard', description: 'Overview', icon: LayoutDashboard },
    { href: '/leads', label: 'Leads', description: 'CRM Pipeline', icon: Users },
    {
        href: '/inbox',
        label: 'Live Inbox',
        description: 'Live WhatsApp Inbox',
        icon: MessageSquare,
        badge: 4,
    },
    { href: '/agent', label: 'Agent', description: 'AI Settings', icon: Bot },
    { href: '/vault', label: 'Knowledge', description: 'Knowledge Vault', icon: Database },
    { href: '/integrations', label: 'Integrations', description: 'Messaging Channels', icon: PlugZap },
    {
        href: '/templates',
        label: 'Templates',
        description: 'PDF Templates',
        icon: FileText,
    },
    { href: '/traces', label: 'Traces', description: 'Pipeline Observability', icon: Activity },
]
