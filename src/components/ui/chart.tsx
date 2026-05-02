'use client'

import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import type { TooltipContentProps } from 'recharts'

import { cn } from '@/lib/utils'

export type ChartConfig = {
    [key: string]: {
        label?: React.ReactNode
        icon?: React.ComponentType
        color?: string
    }
}

type ChartContextProps = {
    config: ChartConfig
}

const ChartContext = React.createContext<ChartContextProps | null>(null)

function useChart() {
    const context = React.useContext(ChartContext)

    if (!context) {
        throw new Error('useChart must be used within a <ChartContainer />')
    }

    return context
}

function ChartContainer({
    id,
    className,
    children,
    config,
    ...props
}: React.ComponentProps<'div'> & {
    config: ChartConfig
    children: React.ReactNode
}) {
    const uniqueId = React.useId()
    const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`

    return (
        <ChartContext.Provider value={{ config }}>
            <div
                data-chart={chartId}
                className={cn(
                    'flex aspect-video min-h-0 min-w-0 w-full justify-center text-xs text-[var(--text-muted)]',
                    '[&_.recharts-cartesian-axis-tick_text]:fill-[var(--text-muted)]',
                    '[&_.recharts-cartesian-grid_line[stroke="#ccc"]]:stroke-[var(--border)]',
                    '[&_.recharts-curve.recharts-tooltip-cursor]:stroke-[var(--border-strong)]',
                    '[&_.recharts-dot[stroke="#fff"]]:stroke-transparent',
                    '[&_.recharts-layer]:outline-hidden',
                    '[&_.recharts-polar-grid_[stroke="#ccc"]]:stroke-[var(--border)]',
                    '[&_.recharts-radial-bar-background-sector]:fill-[var(--muted)]',
                    '[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-[var(--surface-hover)]',
                    '[&_.recharts-reference-line_[stroke="#ccc"]]:stroke-[var(--border)]',
                    '[&_.recharts-sector[stroke="#fff"]]:stroke-transparent',
                    '[&_.recharts-sector]:outline-hidden',
                    '[&_.recharts-surface]:outline-hidden',
                    className,
                )}
                {...props}
            >
                <ChartStyle id={chartId} config={config} />
                {children}
            </div>
        </ChartContext.Provider>
    )
}

const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
    const colorConfig = Object.entries(config).filter(([, itemConfig]) => itemConfig.color)

    if (!colorConfig.length) {
        return null
    }

    return (
        <style
            dangerouslySetInnerHTML={{
                __html: `
[data-chart=${id}] {
${colorConfig.map(([key, itemConfig]) => `  --color-${key}: ${itemConfig.color};`).join('\n')}
}
`,
            }}
        />
    )
}

const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({
    active,
    payload,
    className,
    indicator = 'dot',
    hideLabel = false,
    hideIndicator = false,
    label,
    labelFormatter,
    labelClassName,
    formatter,
    color,
    nameKey,
    labelKey,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
    React.ComponentProps<'div'> & {
        hideLabel?: boolean
        hideIndicator?: boolean
        indicator?: 'line' | 'dot' | 'dashed'
        nameKey?: string
        labelKey?: string
    } & Partial<Pick<TooltipContentProps, 'active' | 'payload' | 'label'>>) {
    const { config } = useChart()

    const tooltipLabel = React.useMemo(() => {
        if (hideLabel || !payload?.length) {
            return null
        }

        const [item] = payload
        const key = `${labelKey || item?.dataKey || item?.name || 'value'}`
        const itemConfig = getPayloadConfigFromPayload(config, item, key)
        const value =
            !labelKey && typeof label === 'string'
                ? config[label]?.label || label
                : itemConfig?.label || label

        if (labelFormatter) {
            return (
                <div className={cn('font-medium text-[var(--text)]', labelClassName)}>
                    {labelFormatter(value, payload)}
                </div>
            )
        }

        if (!value) {
            return null
        }

        return <div className={cn('font-medium text-[var(--text)]', labelClassName)}>{value}</div>
    }, [config, hideLabel, label, labelFormatter, labelClassName, labelKey, payload])

    if (!active || !payload?.length) {
        return null
    }

    const nestLabel = payload.length === 1 && indicator !== 'dot'

    return (
        <div
            className={cn(
                'grid min-w-32 items-start gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs shadow-lg',
                className,
            )}
        >
            {!nestLabel ? tooltipLabel : null}
            <div className="grid gap-1.5">
                {payload.map((item, index) => {
                    const key = `${nameKey || item.name || item.dataKey || 'value'}`
                    const itemConfig = getPayloadConfigFromPayload(config, item, key)
                    const indicatorColor = color || item.payload?.fill || item.color

                    return (
                        <div
                            key={`${item.dataKey}-${index}`}
                            className={cn(
                                'flex w-full flex-wrap items-stretch gap-2',
                                indicator === 'dot' && 'items-center',
                            )}
                        >
                            {formatter && item?.value !== undefined && item.name ? (
                                formatter(item.value, item.name, item, index, payload)
                            ) : (
                                <>
                                    {itemConfig?.icon ? (
                                        <itemConfig.icon />
                                    ) : (
                                        !hideIndicator && (
                                            <div
                                                className={cn(
                                                    'shrink-0 rounded-[2px] border-[var(--color-border)] bg-[var(--color-bg)]',
                                                    {
                                                        'h-2.5 w-2.5': indicator === 'dot',
                                                        'w-1': indicator === 'line',
                                                        'w-0 border-[1.5px] border-dashed bg-transparent':
                                                            indicator === 'dashed',
                                                        'my-0.5': nestLabel && indicator === 'dashed',
                                                    },
                                                )}
                                                style={
                                                    {
                                                        '--color-bg': indicatorColor,
                                                        '--color-border': indicatorColor,
                                                    } as React.CSSProperties
                                                }
                                            />
                                        )
                                    )}
                                    <div
                                        className={cn(
                                            'flex flex-1 justify-between gap-3 leading-none',
                                            nestLabel ? 'items-end' : 'items-center',
                                        )}
                                    >
                                        <div className="grid gap-1.5">
                                            {nestLabel ? tooltipLabel : null}
                                            <span className="text-[var(--text-muted)]">
                                                {itemConfig?.label || item.name}
                                            </span>
                                        </div>
                                        {item.value !== undefined && (
                                            <span className="ml-auto font-mono font-medium tabular-nums text-[var(--text)]">
                                                {Number(item.value).toLocaleString()}
                                            </span>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function getPayloadConfigFromPayload(
    config: ChartConfig,
    payload: unknown,
    key: string,
): ChartConfig[string] | undefined {
    if (typeof payload !== 'object' || payload === null) {
        return config[key]
    }

    const payloadRecord = payload as Record<string, unknown>
    const nestedPayload =
        typeof payloadRecord.payload === 'object' && payloadRecord.payload !== null
            ? (payloadRecord.payload as Record<string, unknown>)
            : undefined
    const configLabelKey =
        typeof nestedPayload?.[key] === 'string'
            ? (nestedPayload[key] as string)
            : typeof payloadRecord[key] === 'string'
              ? (payloadRecord[key] as string)
              : key

    return config[configLabelKey] || config[key]
}

export { ChartContainer, ChartTooltip, ChartTooltipContent }
