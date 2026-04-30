"use client";

import { ArrowUpRight, Bot, Clock, Database, MessageSquare, Target, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IntegrationLogo } from "@/components/ui/integration-logo";
import { SectionHeader } from "@/components/ui/section-header";
import { Sparkline } from "@/components/ui/sparkline";
import { events, metrics } from "@/lib/mock-data";
import { actionLog } from "@/lib/utils";

const toneColor = {
  accent: "var(--accent)",
  success: "var(--success)",
  warn: "var(--warn)",
  error: "var(--error)",
  purple: "var(--purple)",
  blue: "var(--blue)",
  muted: "var(--text-muted)",
};

const metricIcons: Record<string, typeof MessageSquare> = {
  "Active conversations": MessageSquare,
  "Qualified leads": UserCheck,
  "Bot resolution": Bot,
};

export function DashboardView() {
  return (
    <div className="h-full overflow-auto px-7 py-6">
      <div className="grid grid-cols-3 gap-4">
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.label] ?? Target;
          const color = toneColor[metric.tone];

          return (
            <Card key={metric.label} className="relative min-h-32 overflow-hidden p-5 transition hover:border-[var(--border-strong)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">{metric.label}</p>
                  <p className="mt-1 text-3xl font-bold leading-none text-[var(--text)]">{metric.value}</p>
                </div>
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    color,
                    backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)`,
                    borderColor: `color-mix(in srgb, ${color} 24%, var(--border))`,
                  }}
                >
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="absolute bottom-5 left-5 flex items-center gap-1 text-[12px] font-semibold" style={{ color }}>
                <ArrowUpRight className="size-3" />
                <span>{metric.delta} this week</span>
              </p>
              <div className="absolute bottom-4 right-5">
                <Sparkline data={metric.data} color={color} width={92} height={34} />
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-[1.05fr_0.95fr] gap-5">
        <Card className="p-5">
          <SectionHeader title="Bot Health" subtitle="Live WhatsApp and model execution status" />
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md bg-[var(--surface-raised)] p-4">
              <div className="mb-4 flex items-center gap-2">
                <IntegrationLogo name="WhatsApp" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">WhatsApp Cloud</p>
                  <p className="text-[12px] text-[var(--success)]">Connected</p>
                </div>
              </div>
              <div className="flex h-10 items-end gap-1">
                {[34, 48, 58, 72, 62, 88, 76, 96].map((height, index) => (
                  <span key={index} className="w-3 rounded-sm bg-[var(--success)]" style={{ height: `${height}%`, opacity: 0.35 + index * 0.07 }} />
                ))}
              </div>
            </div>
            <div className="rounded-md bg-[var(--surface-raised)] p-4">
              <div className="mb-4 flex items-center gap-2">
                <IntegrationLogo name="OpenAI" />
                <div>
                  <p className="text-xs font-semibold text-[var(--text)]">AI Orchestrator</p>
                  <p className="text-[12px] text-[var(--success)]">96% resolved</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {["0.8s", "12k", "99.9%"].map((value, index) => (
                  <div key={value} className="rounded bg-[var(--surface)] p-2">
                    <p className="text-xs font-semibold text-[var(--accent)]">{value}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{["latency", "tokens", "uptime"][index]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader
            title="Command Queue"
            subtitle="Automation timeline"
            action={
              <Button variant="ghost" onClick={actionLog} icon={<Clock className="size-3" />} className="rounded border border-[var(--border)] px-2 py-1 text-[color:var(--text-muted)] transition">
                Live
              </Button>
            }
          />
          <div className="space-y-2">
            {events.slice(0, 5).map((event) => {
              const Icon = event.icon;
              return (
                <div key={`${event.time}-${event.title}`} className="flex items-center gap-3 rounded-md bg-[var(--surface-raised)] px-3 py-2.5">
                  <span className="flex size-7 items-center justify-center rounded-md bg-[var(--surface)]" style={{ color: toneColor[event.tone] }}>
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[var(--text)]">{event.title}</p>
                    <p className="truncate text-[12px] text-[var(--text-muted)]">{event.detail}</p>
                  </div>
                  <span className="text-[12px] text-[var(--text-subtle)]">{event.time}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <SectionHeader title="Event Feed" subtitle="Recent AI, CRM, and RAG activity" />
        <div className="grid grid-cols-4 gap-3">
          {events.map((event) => {
            const Icon = event.icon;
            return (
              <Button key={`${event.time}-${event.title}`} variant="soft" onClick={actionLog} className="block w-full rounded-md bg-[var(--surface-raised)] p-3 text-left transition">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-[var(--accent-soft)]">
                    <Icon className="size-3" style={{ color: toneColor[event.tone] }} />
                  </span>
                  <span className="text-[12px] text-[var(--text-subtle)]">{event.time}</span>
                </div>
                <p className="truncate text-xs font-semibold text-[var(--text)]">{event.title}</p>
                <p className="mt-1 truncate text-[12px] text-[var(--text-muted)]">{event.detail}</p>
              </Button>
            );
          })}
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-3 gap-4">
        {[
          { icon: Bot, label: "Agent Mode", value: "Autonomous", tone: "accent" as const },
          { icon: MessageSquare, label: "Channels", value: "WhatsApp", tone: "success" as const },
          { icon: Database, label: "RAG Index", value: "517 chunks", tone: "purple" as const },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="flex items-center gap-3 p-4">
              <Icon className="size-5" style={{ color: toneColor[item.tone] }} />
              <div>
                <p className="text-[12px] text-[var(--text-muted)]">{item.label}</p>
                <p className="text-sm font-semibold text-[var(--text)]">{item.value}</p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
