"use client";

import { BarChart3, Crown, ShieldCheck, UserCog, Users } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import { staff as initialStaff } from "@/lib/mock-data";
import { actionLog, cn } from "@/lib/utils";

export function TeamView() {
  const [staff, setStaff] = useState(initialStaff);

  return (
    <div className="h-full overflow-auto px-7 py-6">
      <div className="mb-5 grid grid-cols-4 gap-4">
        {[
          { label: "Total Agents", value: "5", icon: Users, tone: "text-[var(--accent)]" },
          { label: "Avg response", value: "58s", icon: BarChart3, tone: "text-[var(--success)]" },
          { label: "Handoff quality", value: "89%", icon: ShieldCheck, tone: "text-[var(--purple)]" },
          { label: "Admin seats", value: "1", icon: Crown, tone: "text-[var(--warn)]" },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="flex items-center gap-3 p-4">
              <Icon className={cn("size-5", metric.tone)} />
              <div>
                <p className="text-[12px] text-[var(--text-muted)]">{metric.label}</p>
                <p className="text-2xl font-bold text-[var(--text)]">{metric.value}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-[1fr_330px] gap-5">
        <Card className="p-5">
          <SectionHeader title="Staff Performance" subtitle="Mocked team-level handoff and response quality" />
          <div className="space-y-3">
            {staff.map((member, index) => (
              <div key={member.name} className="grid grid-cols-[1.2fr_0.7fr_0.7fr_0.8fr_auto] items-center gap-4 rounded-md bg-[var(--surface-raised)] px-3 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--accent)]">
                    {member.initials}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[var(--text)]">{member.name}</p>
                    <p className="text-[12px] text-[var(--text-muted)]">{member.role}</p>
                  </div>
                </div>
                <Badge tone={member.tone}>{member.handoff} handoff</Badge>
                <span className="text-[12px] text-[var(--text-muted)]">{member.avgResponse}</span>
                <span className="text-xs font-semibold text-[var(--text)]">{member.resolved} resolved</span>
                <Button
                  variant="ghost"
                  onClick={() => {
                    actionLog();
                    setStaff((items) =>
                      items.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, role: item.role === "Admin" ? "Agent" : "Admin" } : item,
                      ),
                    );
                  }}
                  className="rounded-md border border-[var(--border)] px-2 py-1 text-[color:var(--text-muted)] transition"
                >
                  Toggle role
                </Button>
              </div>
            ))}
          </div>
          {/* TODO: Implement staff analytics using tRPC + Drizzle */}
          <p className="mt-4 text-[12px] text-[var(--text-muted)]">Staff analytics placeholder ready for tRPC + Drizzle.</p>
        </Card>

        <Card className="p-5">
          <SectionHeader title="Role Controls" subtitle="Permission shell only" />
          <div className="space-y-3">
            {["Inbox handoff", "Pipeline access", "Vault training", "Integration admin"].map((permission, index) => (
              <Button key={permission} variant="soft" onClick={actionLog} className="flex w-full items-center justify-between rounded-md bg-[var(--surface-raised)] px-3 py-2 text-left transition">
                <span className="text-xs text-[var(--text)]">{permission}</span>
                <Badge tone={index === 3 ? "warn" : "success"}>{index === 3 ? "Admin" : "Enabled"}</Badge>
              </Button>
            ))}
          </div>
          <div className="mt-5 rounded-md border border-[var(--border)] bg-[var(--app-bg)] p-4">
            <UserCog className="mb-3 size-5 text-[var(--accent)]" />
            <p className="text-xs font-semibold text-[var(--text)]">Prepared for backend injection</p>
            {/* TODO: Implement role management using tRPC + Drizzle */}
            <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">Role management placeholder ready for tRPC + Drizzle.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
