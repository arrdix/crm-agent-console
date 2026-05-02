'use client'

import {
    Activity,
    AlertTriangle,
    BarChart3,
    Clock3,
    FileCheck2,
    FileText,
    Gauge,
    MessageCircle,
    PlugZap,
    ShieldCheck,
    Target,
    Timer,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart'
import type { DashboardAnalytics, DashboardIntentBucket } from '@/lib/dashboard'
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
            <p className="text-xs font-bold text-[var(--text)]">{title}</p>
            <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">{description}</p>
        </div>
    )
}

function SectionTitle({
    badge,
    title,
    description,
    tone = 'muted',
}: {
    badge: string
    title: string
    description: string
    tone?: 'accent' | 'success' | 'warn' | 'error' | 'purple' | 'blue' | 'muted'
}) {
    return (
        <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
                <div className="flex items-center gap-2">
                    <Badge tone={tone}>{badge}</Badge>
                    <span className="text-[12px] font-semibold text-[var(--text-subtle)]">
                        {description}
                    </span>
                </div>
                <h2 className="mt-2 text-base font-bold tracking-normal text-[var(--text)]">
                    {title}
                </h2>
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
        <Card className={cn('p-4', className)}>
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

export function DashboardView({ data }: DashboardViewProps) {
    return (
        <div className="h-full overflow-auto px-4 py-4 lg:px-5 2xl:px-7">
            <section>
                <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <div className="flex items-center gap-2">
                            <Badge tone="accent">Leads qualification</Badge>
                            <span className="text-[12px] font-semibold text-[var(--text-subtle)]">
                                Qualification analytics
                            </span>
                        </div>
                        <h1 className="mt-2 text-base font-bold tracking-normal text-[var(--text)]">
                            Lead Qualification Snapshot
                        </h1>
                    </div>
                    <Badge tone="accent">
                        {data.totalLeads} leads analyzed
                    </Badge>
                </div>

                <div className="grid gap-3 xl:grid-cols-6 2xl:grid-cols-12">
                    <IntentHeatmap className="xl:col-span-6 2xl:col-span-6" data={data} />
                    <ConversionVelocity className="xl:col-span-3 2xl:col-span-3" data={data} />
                    <PillarDistribution className="xl:col-span-3 2xl:col-span-3" data={data} />
                </div>
            </section>

            <section className="mt-4">
                <SectionTitle
                    badge="Last 30 days"
                    description="Telegram operations"
                    title="Message Trends"
                    tone="accent"
                />

                <div className="grid gap-3 2xl:grid-cols-12">
                    <DailyMessageVolume className="2xl:col-span-7" data={data} />
                    <HourlyMessageVolume className="2xl:col-span-5" data={data} />
                </div>
            </section>

            <section className="mt-4">
                <SectionTitle
                    badge="Operational health"
                    description="Latency, trace success, document generation, spam ratio, and API readiness"
                    title="Pipeline Signals"
                    tone="accent"
                />

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                    <SpamValueRatio data={data} />
                    <SuccessfulTraceRates data={data} />
                    <ResponseLatency data={data} />
                    <DocumentGenerationVolume data={data} />
                    <ApiHealth data={data} />
                </div>
            </section>

            <section className="mt-4">
                <SectionTitle
                    badge="Failure & knowledge report"
                    description="Step failures and knowledge sources that need review"
                    title="Failure & Knowledge Analysis"
                    tone="accent"
                />

                <div className="grid gap-3 2xl:grid-cols-12">
                    <StepFailureAnalysis className="2xl:col-span-7" data={data} />
                    <TopKnowledgeSources className="2xl:col-span-5" data={data} />
                </div>
            </section>
        </div>
    )
}
