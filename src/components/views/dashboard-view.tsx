'use client'

import Link from 'next/link'
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    BarChart3,
    CheckCircle2,
    Clock3,
    CircleAlert,
    FileCheck2,
    FileText,
    Gauge,
    MessageCircle,
    Lock,
    PlugZap,
    ShieldCheck,
    Target,
    Timer,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart'
import { InfoHint } from '@/components/ui/info-hint'
import type {
    DashboardAnalytics,
    DashboardIntentBucket,
    DashboardSetupChecklistItem,
} from '@/lib/dashboard'
import { cn } from '@/lib/utils'

type DashboardViewProps = {
    data: DashboardAnalytics
}

type DashboardCardProps = Pick<DashboardViewProps, 'data'> & {
    className?: string
}

const heatmapToneClass: Record<DashboardIntentBucket['id'], string> = {
    zero: 'bg-[var(--surface-raised)] text-[var(--text-muted)]',
    low: 'text-[var(--text)]',
    medium: 'text-[var(--text)]',
    qualified: 'text-[var(--accent-contrast)]',
    high: 'bg-[var(--accent)] text-[var(--accent-contrast)]',
}

const heatmapAccentRamp: Partial<Record<DashboardIntentBucket['id'], string>> = {
    low: 'color-mix(in srgb, var(--accent) 24%, var(--border-strong))',
    medium: 'color-mix(in srgb, var(--accent) 46%, var(--border-strong))',
    qualified: 'color-mix(in srgb, var(--accent) 72%, var(--border-strong))',
}

const messageVolumeChartConfig = {
    count: {
        label: 'Message',
        color: 'var(--accent)',
    },
} satisfies ChartConfig

function formatHours(value: number | null) {
    if (value === null) {
        return '-'
    }

    if (value < 1) {
        return `${Math.round(value * 60)}m`
    }

    if (value < 24) {
        return `${value.toFixed(value % 1 === 0 ? 0 : 1)}h`
    }

    const days = value / 24

    return `${days.toFixed(days % 1 === 0 ? 0 : 1)}d`
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value))
}

function formatLatency(value: number | null) {
    if (value === null) {
        return '-'
    }

    if (value < 1000) {
        return `${Math.round(value)}ms`
    }

    const seconds = value / 1000

    if (seconds < 60) {
        return `${seconds.toFixed(seconds >= 10 ? 0 : 1)}s`
    }

    const minutes = seconds / 60

    return `${minutes.toFixed(minutes >= 10 ? 0 : 1)}m`
}

function numberFormatter(value: number) {
    return new Intl.NumberFormat('en-US').format(value)
}

function CompactEmpty({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex min-h-28 flex-col justify-center rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-3">
            <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-[var(--text)]">{title}</p>
                <InfoHint content={description} label={`${title} details`} />
            </div>
        </div>
    )
}

function SectionEmpty({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex min-h-40 flex-col justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-5">
            <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-[var(--text)]">{title}</p>
                <InfoHint content={description} label={`${title} details`} />
            </div>
        </div>
    )
}

function getChecklistStepState(
    items: DashboardSetupChecklistItem[],
    index: number,
    item: DashboardSetupChecklistItem,
) {
    const priorItemsComplete = items.slice(0, index).every((previousItem) => previousItem.isComplete)
    const isCurrent = !item.isComplete && priorItemsComplete
    const isLocked = !item.isComplete && !priorItemsComplete

    return {
        isCurrent,
        isLocked,
    }
}

function SectionTitle({
    badge,
    title,
    description,
    statLabel,
    statValue,
    tone = 'muted',
}: {
    badge: string
    title: string
    description: string
    statLabel?: string
    statValue?: string
    tone?: 'accent' | 'success' | 'warn' | 'error' | 'purple' | 'blue' | 'muted'
}) {
    return (
        <div className="mb-5 border-b border-[var(--border)] pb-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                        <Badge tone={tone}>{badge}</Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                        <h2 className="max-w-3xl text-[1.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text)] sm:text-[1.5rem]">
                            {title}
                        </h2>
                        <InfoHint content={description} label={`${title} details`} />
                    </div>
                </div>

                {statLabel && statValue ? (
                    <div className="sm:border-l sm:border-[var(--border)] sm:pl-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                            {statLabel}
                        </p>
                        <p className="mt-1 text-right text-lg font-semibold tabular-nums tracking-[-0.01em] text-[var(--text)] sm:text-xl">
                            {statValue}
                        </p>
                    </div>
                ) : null}
            </div>
        </div>
    )
}

function MiniBarSeries({ data }: { data: number[] }) {
    const max = Math.max(...data, 1)

    return (
        <div className="flex h-16 items-end gap-1">
            {data.map((value, index) => (
                <div key={`${index}-${value}`} className="flex min-w-0 flex-1 items-end">
                    <div
                        className="w-full rounded-t-sm bg-[var(--border-strong)] opacity-90"
                        style={{ height: `${value > 0 ? Math.max(10, (value / max) * 100) : 3}%` }}
                    />
                </div>
            ))}
        </div>
    )
}

function ResponseLatency({ className, data }: DashboardCardProps) {
    const latency = data.responseLatency

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Response Latency</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Inbound Telegram message to first AI reply.
                    </p>
                </div>
                <Timer className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {latency.sampleCount === 0 ? (
                <CompactEmpty
                    title="No latency samples"
                    description="Latency appears after user messages receive AI replies."
                />
            ) : (
                <div className="space-y-4">
                    <div>
                        <p className="text-3xl font-extrabold leading-none text-[var(--text)]">
                            {formatLatency(latency.averageMs)}
                        </p>
                        <p className="mt-1 text-[12px] font-semibold text-[var(--text-muted)]">
                            {latency.sampleCount} reply samples
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md bg-[var(--surface-raised)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                                Median
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {formatLatency(latency.medianMs)}
                            </p>
                        </div>
                        <div className="rounded-md bg-[var(--surface-raised)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                                P95
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {formatLatency(latency.p95Ms)}
                            </p>
                        </div>
                    </div>

                    <MiniBarSeries data={latency.recentPoints} />
                </div>
            )}
        </Card>
    )
}

function DocumentGenerationVolume({ className, data }: DashboardCardProps) {
    const delivered = data.documentGenerationVolume.delivered

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">
                        Offering PDFs Delivered
                    </h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Successfully generated and sent via Telegram.
                    </p>
                </div>
                <FileCheck2 className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {delivered === 0 ? (
                <CompactEmpty
                    title="No delivered PDFs"
                    description="Volume appears after Offering PDFs are successfully delivered."
                />
            ) : (
                <div className="space-y-4">
                    <div>
                        <p className="text-3xl font-extrabold leading-none text-[var(--text)]">
                            {numberFormatter(delivered)}
                        </p>
                        <p className="mt-1 text-[12px] font-semibold text-[var(--text-muted)]">
                            Last 30 days
                        </p>
                    </div>
                    <div className="rounded-md bg-[var(--surface-raised)] p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                            Delivery source
                        </p>
                        <p className="mt-1 text-[12px] font-bold text-[var(--text)]">
                            Telegram sendDocument success records
                        </p>
                    </div>
                </div>
            )}
        </Card>
    )
}

function DailyMessageVolume({ className, data }: DashboardCardProps) {
    const trend = data.messageVolumeTrends
    const visibleDays = trend.daily
    const values = visibleDays.map((point) => point.count)

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Daily Message Volume</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Prospect activity across recent days.
                    </p>
                </div>
                <MessageCircle className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {trend.total === 0 ? (
                <CompactEmpty
                    title="No Telegram messages"
                    description="Daily trends appear after prospects send Telegram messages."
                />
            ) : (
                <div className="min-w-0">
                    <div className="mb-3 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-2xl font-extrabold leading-none text-[var(--text)]">
                                {numberFormatter(trend.total)}
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-muted)]">
                                messages in 30 days
                            </p>
                        </div>
                        <p className="shrink-0 text-[12px] font-bold text-[var(--text-muted)]">
                            Peak day {Math.max(...values)}
                        </p>
                    </div>

                    <div className="overflow-x-auto pb-1">
                        <ChartContainer
                            config={messageVolumeChartConfig}
                            className="h-44 w-full min-w-[520px] sm:min-w-[620px] 2xl:min-w-0"
                        >
                            <BarChart
                                accessibilityLayer
                                responsive
                                data={visibleDays}
                                margin={{ left: 0, right: 0 }}
                                style={{ width: '100%', height: '100%' }}
                            >
                                <CartesianGrid
                                    vertical={false}
                                    stroke="var(--border-strong)"
                                    strokeDasharray="3 3"
                                />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    interval={4}
                                    minTickGap={10}
                                    fontSize={10}
                                />
                                <YAxis hide domain={[0, 'dataMax']} />
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent indicator="line" />}
                                />
                                <Bar dataKey="count" fill="var(--color-count)" radius={[3, 3, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    </div>
                </div>
            )}
        </Card>
    )
}

function HourlyMessageVolume({ className, data }: DashboardCardProps) {
    const trend = data.messageVolumeTrends
    const values = trend.hourly.map((point) => point.count)
    const max = Math.max(...values, 1)

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Hourly Activity</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        When prospects are most active.
                    </p>
                </div>
                <BarChart3 className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {trend.total === 0 ? (
                <CompactEmpty
                    title="No hourly activity"
                    description="Hourly patterns appear after Telegram messages are captured."
                />
            ) : (
                <div>
                    <div className="mb-3 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-2xl font-extrabold leading-none text-[var(--text)]">
                                {trend.peakHour ?? '-'}
                            </p>
                            <p className="mt-1 text-[12px] font-semibold text-[var(--text-muted)]">
                                peak hour
                            </p>
                        </div>
                        <p className="shrink-0 text-[12px] font-bold text-[var(--text-muted)]">
                            Max {max}
                        </p>
                    </div>

                    <div className="overflow-x-auto pb-1">
                        <ChartContainer
                            config={messageVolumeChartConfig}
                            className="h-44 w-full min-w-[480px] sm:min-w-[560px] 2xl:min-w-0"
                        >
                            <BarChart
                                accessibilityLayer
                                responsive
                                data={trend.hourly}
                                margin={{ left: 0, right: 0 }}
                                style={{ width: '100%', height: '100%' }}
                            >
                                <CartesianGrid
                                    vertical={false}
                                    stroke="var(--border-strong)"
                                    strokeDasharray="3 3"
                                />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    interval={5}
                                    minTickGap={10}
                                    fontSize={10}
                                    tickFormatter={(value: string) => value.slice(0, 2)}
                                />
                                <YAxis hide domain={[0, 'dataMax']} />
                                <ChartTooltip
                                    cursor={false}
                                    content={<ChartTooltipContent indicator="line" />}
                                />
                                <Bar dataKey="count" fill="var(--color-count)" radius={[3, 3, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    </div>
                </div>
            )}
        </Card>
    )
}

function PillarDistribution({ className, data }: DashboardCardProps) {
    const maxCount = Math.max(...data.pillarDistribution.map((item) => item.count), 1)

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">
                        Lead Distribution by Pillar
                    </h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Budget vs timeline coverage.
                    </p>
                </div>
                <Target className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {data.totalLeads === 0 ? (
                <CompactEmpty
                    title="No lead data"
                    description="Pillar distribution appears after Telegram leads are captured."
                />
            ) : (
                <div className="space-y-3">
                    {data.pillarDistribution.map((item) => (
                        <div key={item.key}>
                            <div className="mb-1.5 flex items-center justify-between gap-3">
                                <span className="min-w-0 truncate text-xs font-semibold text-[var(--text)]">
                                    {item.label}
                                </span>
                                <span className="shrink-0 text-[12px] font-bold text-[var(--text-muted)]">
                                    {item.count} leads · {item.percentage}%
                                </span>
                            </div>
                            <div className="h-5 overflow-hidden rounded-md bg-[var(--surface-raised)]">
                                <div
                                    className={cn(
                                        'flex h-full min-w-7 items-center justify-end rounded-md px-2 text-[11px] font-bold',
                                        'bg-white text-[var(--accent-contrast)]',
                                    )}
                                    style={{
                                        width: `${Math.max(8, (item.count / maxCount) * 100)}%`,
                                    }}
                                >
                                    {item.count}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    )
}

function IntentHeatmap({ className, data }: DashboardCardProps) {
    const maxCount = Math.max(...data.intentHeatmap.map((bucket) => bucket.count), 1)
    const topBucket = data.intentHeatmap.slice().sort((a, b) => b.count - a.count)[0] ?? null

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">
                        Intent Score Distribution
                    </h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Lead volume by score band.
                    </p>
                </div>
                <Gauge className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {data.totalLeads === 0 ? (
                <CompactEmpty
                    title="No intent scores"
                    description="Intent score volume appears after the AI evaluates conversations."
                />
            ) : (
                <div className="grid gap-4 lg:grid-cols-[0.9fr_1.4fr]">
                    <div className="rounded-md bg-[var(--surface-raised)] p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                            Largest band
                        </p>
                        <p className="mt-2 text-3xl font-extrabold leading-none text-[var(--text)]">
                            {topBucket?.label ?? '-'}
                        </p>
                        <p className="mt-2 text-[12px] font-semibold text-[var(--text-muted)]">
                            {topBucket
                                ? `${topBucket.count} leads · ${topBucket.percentage}% of analyzed leads`
                                : 'No scored leads'}
                        </p>
                    </div>

                    <div className="space-y-2.5">
                        {data.intentHeatmap.map((bucket) => (
                            <div
                                key={bucket.id}
                                className="grid grid-cols-[58px_minmax(0,1fr)_70px] items-center gap-3"
                            >
                                <span
                                    className={cn(
                                        'rounded px-2 py-1 text-center text-[11px] font-bold',
                                        heatmapToneClass[bucket.id],
                                    )}
                                    style={
                                        heatmapAccentRamp[bucket.id]
                                            ? { backgroundColor: heatmapAccentRamp[bucket.id] }
                                            : undefined
                                    }
                                >
                                    {bucket.label}
                                </span>
                                <div className="h-5 overflow-hidden rounded-md bg-[var(--surface-raised)]">
                                    <div
                                        className={cn(
                                            'flex h-full min-w-8 items-center justify-end rounded-md px-2 text-[11px] font-bold',
                                            bucket.id !== 'zero'
                                                ? bucket.id === 'high' || bucket.id === 'qualified'
                                                    ? 'text-[var(--accent-contrast)]'
                                                    : 'text-[var(--text)]'
                                                : 'bg-[var(--border-strong)] text-[var(--text-muted)]',
                                        )}
                                        style={{
                                            backgroundColor:
                                                bucket.id === 'high'
                                                    ? 'var(--accent)'
                                                    : heatmapAccentRamp[bucket.id],
                                            width: `${bucket.count > 0 ? Math.max(10, (bucket.count / maxCount) * 100) : 2}%`,
                                        }}
                                    >
                                        {bucket.count > 0 ? bucket.count : null}
                                    </div>
                                </div>
                                <span className="text-right text-[12px] font-bold text-[var(--text-muted)]">
                                    {bucket.percentage}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Card>
    )
}

function ConversionVelocity({ className, data }: DashboardCardProps) {
    const velocity = data.conversionVelocity

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Conversion Velocity</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        First seen to high intent.
                    </p>
                </div>
                <Clock3 className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {velocity.convertedLeadCount === 0 ? (
                <CompactEmpty
                    title="No high-intent conversions"
                    description="Velocity appears after leads reach high-intent qualification."
                />
            ) : (
                <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                        <div className="rounded-md bg-[var(--surface-raised)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                                Average
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {formatHours(velocity.averageHours)}
                            </p>
                        </div>
                        <div className="rounded-md bg-[var(--surface-raised)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                                Median
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {formatHours(velocity.medianHours)}
                            </p>
                        </div>
                        <div className="rounded-md bg-[var(--surface-raised)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                                Converted
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {velocity.convertedLeadCount}
                            </p>
                        </div>
                    </div>

                    <div className="max-h-64 min-w-0 space-y-1.5 overflow-auto pr-1">
                        {velocity.recentLeads.map((lead) => (
                            <div
                                key={lead.id}
                                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-md bg-[var(--surface-raised)] px-2.5 py-2"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-[12px] font-bold text-[var(--text)]">
                                        {lead.name}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                        {formatDate(lead.firstSeen)} to{' '}
                                        {formatDate(lead.convertedAt)}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[12px] font-bold text-[var(--text-muted)]">
                                        {formatHours(lead.conversionHours)}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">
                                        {lead.intentScore}/100
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Card>
    )
}

function TopKnowledgeSources({ className, data }: DashboardCardProps) {
    const maxRetrievals = Math.max(
        ...data.topKnowledgeSources.map((source) => source.retrievals),
        1,
    )

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Top Knowledge Sources</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Most retrieved vault documents.
                    </p>
                </div>
                <FileText className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {data.topKnowledgeSources.length === 0 ? (
                <CompactEmpty
                    title="No retrieved sources"
                    description="Knowledge usage appears after AI replies cite vault chunks."
                />
            ) : (
                <div className="max-h-[360px] space-y-3 overflow-auto pr-1">
                    {data.topKnowledgeSources.map((source, index) => (
                        <div key={source.sourceName}>
                            <div className="mb-1.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                                <span className="flex size-5 items-center justify-center rounded-md bg-[var(--surface-raised)] text-[11px] font-bold text-[var(--text-muted)]">
                                    {index + 1}
                                </span>
                                <span className="truncate text-xs font-semibold text-[var(--text)]">
                                    {source.sourceName}
                                </span>
                                <span className="shrink-0 text-[12px] font-bold text-[var(--text-muted)]">
                                    {source.retrievals} · {source.percentage}%
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                                <div
                                    className="h-full rounded-full bg-[var(--border-strong)]"
                                    style={{
                                        width: `${Math.max(6, (source.retrievals / maxRetrievals) * 100)}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    )
}

function SpamValueRatio({ className, data }: DashboardCardProps) {
    const ratio = data.spamValueRatio

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Spam vs. Value Ratio</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Dropped vs lead extraction.
                    </p>
                </div>
                <ShieldCheck className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {ratio.total === 0 ? (
                <CompactEmpty
                    title="No spam decisions"
                    description="Ratio appears after incoming messages complete spam screening."
                />
            ) : (
                <div className="space-y-4">
                    <div className="flex h-6 overflow-hidden rounded-md bg-[var(--surface-raised)]">
                        <div
                            className="flex items-center justify-center bg-[var(--warn)] text-[11px] font-bold text-white"
                            style={{ width: `${ratio.droppedPercentage}%` }}
                        >
                            {ratio.droppedPercentage >= 16 ? `${ratio.droppedPercentage}%` : null}
                        </div>
                        <div
                            className="flex items-center justify-center bg-[var(--success)] text-[11px] font-bold text-white"
                            style={{ width: `${ratio.proceededPercentage}%` }}
                        >
                            {ratio.proceededPercentage >= 16
                                ? `${ratio.proceededPercentage}%`
                                : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-md bg-[var(--warn-soft)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--warn)]">
                                Dropped
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {ratio.dropped}
                            </p>
                        </div>
                        <div className="rounded-md bg-[var(--success-soft)] p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--success)]">
                                Lead extraction
                            </p>
                            <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                {ratio.proceeded}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    )
}

function SuccessfulTraceRates({ className, data }: DashboardCardProps) {
    const health = data.traceHealth
    const items = [
        {
            label: 'Success',
            count: health.success,
            percentage: health.successPercentage,
            className: 'bg-[var(--success)]',
            textClassName: 'text-[var(--success)]',
        },
        {
            label: 'Failure',
            count: health.failed,
            percentage: health.failedPercentage,
            className: 'bg-[var(--error)]',
            textClassName: 'text-[var(--error)]',
        },
        {
            label: 'Dropped',
            count: health.dropped,
            percentage: health.droppedPercentage,
            className: 'bg-[var(--warn)]',
            textClassName: 'text-[var(--warn)]',
        },
    ]

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">Successful Trace Rates</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        30-day pipeline health.
                    </p>
                </div>
                <Activity className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {health.total === 0 ? (
                <CompactEmpty
                    title="No completed traces"
                    description="Trace rates appear after pipeline runs finish or drop."
                />
            ) : (
                <div className="space-y-3">
                    {items.map((item) => (
                        <div key={item.label}>
                            <div className="mb-1.5 flex items-center justify-between gap-3">
                                <span
                                    className={cn(
                                        'min-w-0 truncate text-xs font-semibold',
                                        item.textClassName,
                                    )}
                                >
                                    {item.label}
                                </span>
                                <span className="shrink-0 text-[12px] font-bold text-[var(--text-muted)]">
                                    {item.count} traces · {item.percentage}%
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-raised)]">
                                <div
                                    className={cn('h-full rounded-full', item.className)}
                                    style={{ width: `${item.percentage}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    )
}

function StepFailureAnalysis({ className, data }: DashboardCardProps) {
    const rows = data.stepFailureAnalysis
    const totalFailures = rows.reduce((sum, row) => sum + row.failures, 0)

    return (
        <Card className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">
                        Step-Level Failure Analysis
                    </h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Where pipeline errors are happening.
                    </p>
                </div>
                <AlertTriangle className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            {rows.every((row) => row.attempts === 0) ? (
                <CompactEmpty
                    title="No pipeline steps"
                    description="Failure analysis appears after traced agent replies run."
                />
            ) : (
                <div className="max-h-[420px] space-y-2 overflow-auto pr-1">
                    {rows.map((row) => {
                        const toneClassName =
                            row.failures > 0
                                ? 'bg-[var(--error-soft)] text-[var(--error)]'
                                : row.attempts > 0
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'bg-[var(--surface-raised)] text-[var(--text-muted)]'

                        return (
                            <div
                                key={row.stepName}
                                className="rounded-md bg-[var(--surface-raised)] p-3"
                            >
                                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-[var(--text)]">
                                            {row.label}
                                        </p>
                                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-[var(--text-muted)]">
                                            {row.latestFailureSummary ??
                                                (row.attempts > 0
                                                    ? 'No recent failures'
                                                    : 'No attempts')}
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            'rounded px-2 py-1 text-[11px] font-bold',
                                            toneClassName,
                                        )}
                                    >
                                        {row.failurePercentage}%
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between gap-3 text-[11px] font-semibold text-[var(--text-muted)]">
                                    <span>{row.attempts} attempts</span>
                                    <span>{row.failures} failed</span>
                                </div>
                            </div>
                        )
                    })}

                    <div className="rounded-md bg-[var(--surface-raised)] px-3 py-2 text-[12px] font-bold text-[var(--text-muted)]">
                        {totalFailures} total failures in the last 30 days
                    </div>
                </div>
            )}
        </Card>
    )
}

function healthToneClass(status: DashboardAnalytics['apiHealth']['gemini']['status']) {
    if (status === 'healthy') {
        return 'bg-[var(--accent-soft)] text-[var(--accent)]'
    }

    if (status === 'degraded') {
        return 'bg-[var(--warn-soft)] text-[var(--warn)]'
    }

    if (status === 'down') {
        return 'bg-[var(--error-soft)] text-[var(--error)]'
    }

    return 'bg-[var(--surface-raised)] text-[var(--text-muted)]'
}

function ApiHealth({ className, data }: DashboardCardProps) {
    const services = [
        {
            key: 'gemini',
            name: 'Gemini API',
            description:
                data.apiHealth.gemini.total > 0
                    ? `${data.apiHealth.gemini.successCount} successful, ${data.apiHealth.gemini.failureCount} failed`
                    : 'No Gemini-backed steps yet',
            health: data.apiHealth.gemini,
        },
        {
            key: 'telegramWebhook',
            name: 'Telegram Webhook',
            description: data.apiHealth.telegramWebhook.lastSeenAt
                ? `Last registration ${formatDate(data.apiHealth.telegramWebhook.lastSeenAt)}`
                : 'No registration event stored',
            health: data.apiHealth.telegramWebhook,
        },
    ]

    return (
        <Card id="telegram-webhook-health" className={cn('p-4', className)}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-[var(--text)]">API Health</h2>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                        Gemini success and webhook registration.
                    </p>
                </div>
                <PlugZap className="size-4 shrink-0 text-[var(--text-subtle)]" />
            </div>

            <div className="space-y-3">
                {services.map((service) => (
                    <div key={service.key} className="rounded-md bg-[var(--surface-raised)] p-3">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[var(--text)]">
                                    {service.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                    {service.description}
                                </p>
                            </div>
                            <span
                                className={cn(
                                    'shrink-0 rounded px-2 py-1 text-[11px] font-bold',
                                    healthToneClass(service.health.status),
                                )}
                            >
                                {service.health.label}
                            </span>
                        </div>
                        {service.health.latestErrorSummary ? (
                            <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-[var(--error)]">
                                {service.health.latestErrorSummary}
                            </p>
                        ) : null}
                    </div>
                ))}
            </div>
        </Card>
    )
}

function SetupChecklist({ className, data }: DashboardCardProps) {
    const checklist = data.setupStatus
    const nextOpenIndex = checklist.items.findIndex((item) => !item.isComplete)
    const nextOpenItem = nextOpenIndex >= 0 ? checklist.items[nextOpenIndex] : null
    const completionRate =
        checklist.totalCount > 0 ? Math.round((checklist.completedCount / checklist.totalCount) * 100) : 0
    const lockedCount = checklist.items.filter(
        (item, index) => getChecklistStepState(checklist.items, index, item).isLocked,
    ).length

    return (
        <section
            className={cn(
                'overflow-hidden rounded-[1.75rem] border border-[var(--border-strong)] bg-[var(--surface-raised)] shadow-none',
                className,
            )}
        >
            <div className="grid min-h-[calc(100dvh-10rem)] gap-0 xl:grid-cols-[minmax(280px,0.92fr)_minmax(0,1.08fr)]">
                <aside className="border-b border-[var(--border)] bg-[var(--surface)] p-5 xl:border-b-0 xl:border-r xl:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <Badge tone={nextOpenItem ? 'warn' : 'success'}>
                                {nextOpenItem ? 'Sequential setup' : 'Setup complete'}
                            </Badge>
                            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text)]">
                                Onboarding checklist
                            </h2>
                            <p className="mt-2 max-w-[34ch] text-[12px] leading-5 text-[var(--text-muted)]">
                                Complete one step at a time. Future steps stay locked until the
                                previous step is finished.
                            </p>
                        </div>

                        <div className="shrink-0 text-right">
                            <p className="text-3xl font-extrabold leading-none text-[var(--text)]">
                                {checklist.completedCount}/{checklist.totalCount}
                            </p>
                            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                                complete
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 rounded-[1.5rem] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                                    Progress
                                </p>
                                <p className="mt-1 text-lg font-bold text-[var(--text)]">
                                    {completionRate}%
                                </p>
                            </div>
                            <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                                {lockedCount} locked
                            </span>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                            <div
                                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                                style={{ width: `${completionRate}%` }}
                            />
                        </div>
                        <p className="mt-3 text-[12px] leading-5 text-[var(--text-muted)]">
                            Keep going. Finish onboarding to unlock the full dashboard.
                        </p>
                    </div>

                    <div className="mt-4 rounded-[1.5rem] border border-[var(--border)] bg-[var(--surface-raised)] p-4">
                        {nextOpenItem ? (
                            <>
                                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-subtle)]">
                                    Next action
                                </p>
                                <p className="mt-2 text-sm font-bold text-[var(--text)]">
                                    {nextOpenItem.label}
                                </p>
                                <p className="mt-2 text-[12px] leading-5 text-[var(--text-muted)]">
                                    {nextOpenItem.howToCheck}
                                </p>
                            </>
                        ) : (
                            <>
                                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--success)]">
                                    All clear
                                </p>
                                <p className="mt-2 text-sm font-bold text-[var(--text)]">
                                    Setup checks are complete.
                                </p>
                                <p className="mt-2 text-[12px] leading-5 text-[var(--text-muted)]">
                                    The dashboard can now run as a full operational console.
                                </p>
                            </>
                        )}
                    </div>
                </aside>

                <div className="p-4 sm:p-5 xl:p-6">
                    {checklist.items.length === 0 ? (
                        <CompactEmpty
                            title="No checklist items"
                            description="Checklist rows appear after organization state can be resolved."
                        />
                    ) : (
                        <div className="space-y-3">
                            {checklist.items.map((item, index) => {
                                const { isCurrent, isLocked } = getChecklistStepState(
                                    checklist.items,
                                    index,
                                    item,
                                )
                                const StatusIcon = item.isComplete
                                    ? CheckCircle2
                                    : isLocked
                                      ? Lock
                                      : CircleAlert
                                const actionTone = item.isComplete
                                    ? 'soft'
                                    : isCurrent
                                      ? 'default'
                                      : 'outline'

                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-[1.5rem] bg-[var(--surface)] p-4 transition-transform duration-200 hover:-translate-y-[1px]"
                                    >
                                        <div className="flex items-start gap-4">
                                            <div className="flex w-10 shrink-0 flex-col items-center pt-0.5">
                                                <div
                                                    className={cn(
                                                        'flex size-8 items-center justify-center rounded-full border text-[11px] font-extrabold',
                                                        item.isComplete
                                                            ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
                                                            : isCurrent
                                                              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                                              : 'border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-muted)]',
                                                    )}
                                                >
                                                    {item.isComplete ? (
                                                        <CheckCircle2 className="size-4" aria-hidden="true" />
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </div>
                                                {index < checklist.items.length - 1 ? (
                                                    <div className="mt-2 h-full w-px flex-1 bg-[var(--border)]" />
                                                ) : null}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <Badge
                                                                tone={
                                                                    item.isComplete
                                                                        ? 'success'
                                                                        : isCurrent
                                                                          ? 'warn'
                                                                          : 'muted'
                                                                }
                                                            >
                                                                {item.statusLabel}
                                                            </Badge>
                                                            <span className="text-[12px] font-semibold text-[var(--text-subtle)]">
                                                                Step {index + 1}/{checklist.items.length}
                                                            </span>
                                                            {isLocked ? (
                                                                <span className="text-[12px] font-semibold text-[var(--text-subtle)]">
                                                                    Locked until prior steps are done
                                                                </span>
                                                            ) : isCurrent ? (
                                                                <span className="text-[12px] font-semibold text-[var(--text-subtle)]">
                                                                    Next actionable step
                                                                </span>
                                                            ) : null}
                                                        </div>

                                                        <div className="mt-2 flex items-start gap-2">
                                                            <StatusIcon
                                                                className={cn(
                                                                    'mt-0.5 size-4 shrink-0',
                                                                    item.isComplete
                                                                        ? 'text-[var(--success)]'
                                                                        : isLocked
                                                                          ? 'text-[var(--text-subtle)]'
                                                                          : 'text-[var(--warn)]',
                                                                )}
                                                                aria-hidden="true"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-[var(--text)]">
                                                                    {item.label}
                                                                </p>
                                                                <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">
                                                                    {item.howToCheck}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="shrink-0">
                                                        {isLocked ? (
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                disabled
                                                                className="h-8 rounded-md px-2.5 text-[12px]"
                                                            >
                                                                Locked
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                asChild
                                                                variant={actionTone}
                                                                size="sm"
                                                                className="h-8 gap-1.5 rounded-md px-2.5 text-[12px] active:scale-[0.98]"
                                                            >
                                                                <Link href={item.href}>
                                                                    {item.ctaLabel}
                                                                    <ArrowRight className="size-3.5" />
                                                                </Link>
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </section>
    )
}

export function DashboardView({ data }: DashboardViewProps) {
    const onboardingComplete =
        data.hasCompletedOnboarding ||
        data.setupStatus.completedCount === data.setupStatus.totalCount
    const isLeadQualificationEmpty = data.totalLeads === 0
    const isMessageTrendsEmpty = data.messageVolumeTrends.total === 0
    const isApiHealthEmpty = data.apiHealth.gemini.total === 0 && data.apiHealth.telegramWebhook.total === 0
    const isPipelineSignalsEmpty =
        data.spamValueRatio.total === 0 &&
        data.traceHealth.total === 0 &&
        data.responseLatency.sampleCount === 0 &&
        data.documentGenerationVolume.delivered === 0 &&
        isApiHealthEmpty
    const isFailureKnowledgeEmpty =
        data.stepFailureAnalysis.every((row) => row.attempts === 0) &&
        data.topKnowledgeSources.length === 0

    return (
        <div className="h-full overflow-auto px-4 py-4 lg:px-5 2xl:px-7">
            {onboardingComplete ? (
                <>
                    <section>
                        <SectionTitle
                            badge="Leads qualification"
                            description="Qualification analytics"
                            title="Lead Qualification Snapshot"
                            statLabel="leads analyzed"
                            statValue={numberFormatter(data.totalLeads)}
                            tone="accent"
                        />

                        {isLeadQualificationEmpty ? (
                            <SectionEmpty
                                title="No lead qualification data yet"
                                description="This section will populate after Telegram conversations create leads and the AI evaluates their qualification signals."
                            />
                        ) : (
                            <div className="grid gap-3 xl:grid-cols-6 2xl:grid-cols-12">
                                <IntentHeatmap className="xl:col-span-6 2xl:col-span-6" data={data} />
                                <ConversionVelocity className="xl:col-span-3 2xl:col-span-3" data={data} />
                                <PillarDistribution className="xl:col-span-3 2xl:col-span-3" data={data} />
                            </div>
                        )}
                    </section>

                    <section className="mt-4">
                        <SectionTitle
                            badge="Last 30 days"
                            description="Telegram operations"
                            title="Message Trends"
                            tone="accent"
                        />

                        {isMessageTrendsEmpty ? (
                            <SectionEmpty
                                title="No message trend data yet"
                                description="Daily and hourly trends will appear after prospects send Telegram messages in the active organization."
                            />
                        ) : (
                            <div className="grid gap-3 2xl:grid-cols-12">
                                <DailyMessageVolume className="2xl:col-span-7" data={data} />
                                <HourlyMessageVolume className="2xl:col-span-5" data={data} />
                            </div>
                        )}
                    </section>

                    <section className="mt-4">
                        <SectionTitle
                            badge="Operational health"
                            description="Latency, trace success, document generation, spam ratio, and API readiness"
                            title="Pipeline Signals"
                            tone="accent"
                        />

                        {isPipelineSignalsEmpty ? (
                            <SectionEmpty
                                title="No pipeline signal data yet"
                                description="Operational health metrics will appear after messages run through the agent pipeline, replies are generated, documents are delivered, or API checks are recorded."
                            />
                        ) : (
                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                                <SpamValueRatio data={data} />
                                <SuccessfulTraceRates data={data} />
                                <ResponseLatency data={data} />
                                <DocumentGenerationVolume data={data} />
                                <ApiHealth data={data} />
                            </div>
                        )}
                    </section>

                    <section className="mt-4">
                        <SectionTitle
                            badge="Failure & knowledge report"
                            description="Step failures and knowledge sources that need review"
                            title="Failure & Knowledge Analysis"
                            tone="accent"
                        />

                        {isFailureKnowledgeEmpty ? (
                            <SectionEmpty
                                title="No failure or knowledge data yet"
                                description="Step-level failure analysis and top retrieved Knowledge Vault sources will appear after traced agent replies run with vault retrieval."
                            />
                        ) : (
                            <div className="grid gap-3 2xl:grid-cols-12">
                                <StepFailureAnalysis className="2xl:col-span-7" data={data} />
                                <TopKnowledgeSources className="2xl:col-span-5" data={data} />
                            </div>
                        )}
                    </section>
                </>
            ) : (
                <SetupChecklist data={data} />
            )}
        </div>
    )
}
