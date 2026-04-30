"use client";

import { Check, PlugZap, Power, Workflow } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IntegrationLogo } from "@/components/ui/integration-logo";
import { SectionHeader } from "@/components/ui/section-header";
import { automationRules, integrations as initialIntegrations } from "@/lib/mock-data";
import { actionLog, cn } from "@/lib/utils";

export function IntegrationsView() {
  const [integrations, setIntegrations] = useState(initialIntegrations);

  return (
    <div className="h-full overflow-auto px-7 py-6">
      <div className="grid grid-cols-[1fr_1fr] gap-5">
        <Card className="p-5">
          <SectionHeader title="Automations" subtitle="Rules prepared for backend execution" />
          <div className="space-y-3">
            {automationRules.map((rule) => (
              <Button key={rule.trigger} variant="soft" onClick={actionLog} className="flex w-full items-start justify-start gap-3 rounded-md bg-[var(--surface-raised)] p-3 text-left transition">
                <span className={cn("mt-0.5 flex size-5 items-center justify-center rounded-full", rule.active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--surface)] text-[var(--text-subtle)]")}>
                  <Check className="size-3" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text)]">{rule.trigger}</p>
                  <p className="mt-1 text-[12px] leading-4 text-[var(--text-muted)]">{rule.action}</p>
                </div>
                <Badge tone={rule.active ? "success" : "muted"}>{rule.active ? "Active" : "Paused"}</Badge>
              </Button>
            ))}
          </div>
          {/* TODO: Implement automation execution using tRPC + external APIs */}
          <p className="mt-4 text-[12px] text-[var(--text-muted)]">Automation backend placeholder ready for tRPC + external APIs.</p>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Connected Integrations" subtitle="Stripe, Google, Calendly, and Zapier readiness" />
          <div className="space-y-3">
            {integrations.map((integration, index) => (
              <div key={integration.name} className="flex items-center gap-3 rounded-md bg-[var(--surface-raised)] p-3">
                <IntegrationLogo name={integration.name} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--text)]">{integration.name}</p>
                  <p className="truncate text-[12px] text-[var(--text-muted)]">{integration.description}</p>
                  <p className="mt-1 text-[12px] text-[var(--text-subtle)]">{integration.status}</p>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    actionLog();
                    setIntegrations((items) =>
                      items.map((item, itemIndex) => (itemIndex === index ? { ...item, active: !item.active } : item)),
                    );
                  }}
                  className={cn(
                    "relative h-5 w-9 rounded-full border transition",
                    integration.active ? "border-[var(--accent-border)] bg-[var(--accent-strong)]" : "border-[var(--border-strong)] bg-[var(--surface)]",
                  )}
                  aria-label={`Toggle ${integration.name}`}
                >
                  <span className={cn("absolute top-0.5 size-4 rounded-full transition", integration.active ? "left-4 bg-[var(--accent)]" : "left-0.5 bg-[var(--text-subtle)]")} />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4">
        {[
          { icon: PlugZap, label: "Webhook health", value: "99.2%", tone: "text-[var(--success)]" },
          { icon: Workflow, label: "Rules executed", value: "1,842", tone: "text-[var(--accent)]" },
          { icon: Power, label: "Paused flows", value: "3", tone: "text-[var(--warn)]" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="flex items-center gap-3 p-4">
              <Icon className={cn("size-5", item.tone)} />
              <div>
                <p className="text-[12px] text-[var(--text-muted)]">{item.label}</p>
                <p className="text-xl font-bold text-[var(--text)]">{item.value}</p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
