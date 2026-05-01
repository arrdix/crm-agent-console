"use client";

import { Bot, Database, Languages, Play, Save, SlidersHorizontal } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  previewAgentReply,
  saveAgentSettings,
  type PreviewAgentReplyState,
  type SaveAgentSettingsState,
} from "@/app/(dashboard)/agent/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/ui/section-header";
import type { organizations } from "@/db/schema";

const initialSaveState: SaveAgentSettingsState = {
  status: "idle",
  message: "",
};

const initialPreviewState: PreviewAgentReplyState = {
  status: "idle",
  message: "",
  retrievedKnowledge: [],
};

const fieldClassName =
  "w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-xs text-[var(--text)] outline-none transition placeholder:text-[var(--text-subtle)] focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-soft)]";

type AgentViewProps = {
  organization: typeof organizations.$inferSelect;
};

function FieldLabel({ label, detail }: { label: string; detail: string }) {
  return (
    <div className="mb-2 flex items-end justify-between gap-4">
      <label className="text-xs font-semibold text-[var(--text)]">{label}</label>
      <span className="text-right text-[12px] text-[var(--text-muted)]">{detail}</span>
    </div>
  );
}

function MessageLine({ state }: { state: SaveAgentSettingsState | PreviewAgentReplyState }) {
  if (!state.message) {
    return null;
  }

  return (
    <p
      className={
        state.status === "error" ? "text-[12px] text-[var(--error)]" : "text-[12px] text-[var(--success)]"
      }
    >
      {state.message}
    </p>
  );
}

function useMinimumLoading(isPending: boolean, minimumMs = 600) {
  const [visible, setVisible] = useState(false);
  const startedAt = useRef<number | null>(null);

  function startLoading() {
    startedAt.current = Date.now();
    setVisible(true);
  }

  useEffect(() => {
    if (isPending || !visible || startedAt.current === null) {
      return undefined;
    }

    const elapsed = Date.now() - startedAt.current;
    const remaining = Math.max(minimumMs - elapsed, 0);

    const timeout = setTimeout(() => {
      startedAt.current = null;
      setVisible(false);
    }, remaining);

    return () => {
      clearTimeout(timeout);
    };
  }, [isPending, minimumMs, visible]);

  return [visible || isPending, startLoading] as const;
}

export function AgentView({ organization }: AgentViewProps) {
  const router = useRouter();
  const [brandVoice, setBrandVoice] = useState(organization.brandVoice);
  const [replyInstructions, setReplyInstructions] = useState(organization.replyInstructions);
  const [conversationRules, setConversationRules] = useState(organization.conversationRules);
  const [defaultLanguage, setDefaultLanguage] = useState(organization.defaultLanguage);
  const [testMessage, setTestMessage] = useState("Halo, saya mau tanya paket yang cocok untuk bisnis saya.");
  const [saveState, saveAction, isSaving] = useActionState(saveAgentSettings, initialSaveState);
  const [previewState, previewAction, isPreviewing] = useActionState(previewAgentReply, initialPreviewState);
  const [showSaveLoading, startSaveLoading] = useMinimumLoading(isSaving);
  const [showPreviewLoading, startPreviewLoading] = useMinimumLoading(isPreviewing);

  useEffect(() => {
    if (saveState.status === "success") {
      router.refresh();
    }
  }, [router, saveState.status]);

  return (
    <div className="h-full overflow-auto px-7 py-6">
      <div className="mb-5">
        <h2 className="text-[14px] font-semibold text-[var(--text)]">Agent</h2>
        <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">AI personality · Reply preview</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)] gap-5 max-[1100px]:grid-cols-1">
        <div className="space-y-5">
          <Card className="p-5">
            <SectionHeader
              title="AI Personality"
              subtitle="Organization-level behavior for Telegram replies"
              action={<SlidersHorizontal className="size-4 text-[var(--accent)]" />}
            />

            <form action={saveAction} className="space-y-5" onSubmit={startSaveLoading}>
              <input type="hidden" name="organizationId" value={organization.id} />

              <section>
                <FieldLabel label="Brand Voice" detail="How the agent should sound" />
                <textarea
                  name="brandVoice"
                  value={brandVoice}
                  onChange={(event) => setBrandVoice(event.target.value)}
                  rows={4}
                  className={fieldClassName}
                />
              </section>

              <section>
                <FieldLabel label="Reply Instructions" detail="Formatting and response style" />
                <textarea
                  name="replyInstructions"
                  value={replyInstructions}
                  onChange={(event) => setReplyInstructions(event.target.value)}
                  rows={5}
                  className={fieldClassName}
                />
              </section>

              <section>
                <FieldLabel label="Conversation Rules" detail="When to answer, ask, or qualify" />
                <textarea
                  name="conversationRules"
                  value={conversationRules}
                  onChange={(event) => setConversationRules(event.target.value)}
                  rows={6}
                  className={fieldClassName}
                />
              </section>

              <section>
                <FieldLabel label="Default Language" detail="Fixed language for every reply" />
                <div className="relative">
                  <Languages className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <select
                    name="defaultLanguage"
                    value={defaultLanguage}
                    onChange={(event) => setDefaultLanguage(event.target.value)}
                    className={`${fieldClassName} appearance-none pl-9`}
                  >
                    <option value="Indonesian">Indonesian</option>
                    <option value="English">English</option>
                  </select>
                </div>
              </section>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <MessageLine state={saveState} />
                <Button type="submit" loading={showSaveLoading} icon={<Save className="size-3.5" />} className="ml-auto">
                  Save Settings
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-5">
            <SectionHeader
              title="Test Prompt"
              subtitle="Preview the next reply without writing CRM data"
              action={<Bot className="size-4 text-[var(--accent)]" />}
            />

            <form action={previewAction} className="space-y-4" onSubmit={startPreviewLoading}>
              <input type="hidden" name="organizationId" value={organization.id} />
              <input type="hidden" name="brandVoice" value={brandVoice} />
              <input type="hidden" name="replyInstructions" value={replyInstructions} />
              <input type="hidden" name="conversationRules" value={conversationRules} />
              <input type="hidden" name="defaultLanguage" value={defaultLanguage} />

              <div>
                <FieldLabel label="Inbound Message" detail="Draft settings are included" />
                <textarea
                  name="testMessage"
                  value={testMessage}
                  onChange={(event) => setTestMessage(event.target.value)}
                  rows={5}
                  className={fieldClassName}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <MessageLine state={previewState} />
                <Button type="submit" loading={showPreviewLoading} icon={<Play className="size-3.5" />} className="ml-auto">
                  Preview
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <SectionHeader title="Preview Reply" subtitle="Gemini response using vault retrieval" />
            {previewState.warning ? (
              <p className="mb-3 rounded-md bg-[var(--warn-soft)] px-3 py-2 text-[12px] text-[var(--warn)]">
                {previewState.warning}
              </p>
            ) : null}
            <div className="min-h-[148px] rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3 text-xs leading-5 text-[var(--text)]">
              {previewState.replyText ? (
                <p className="whitespace-pre-wrap">{previewState.replyText}</p>
              ) : (
                <p className="text-[var(--text-muted)]">Run a preview to see the generated Telegram reply.</p>
              )}
            </div>

            <div className="mt-4 border-t border-[var(--border)] pt-4">
              <div className="mb-2 flex items-center gap-2">
                <Database className="size-3.5 text-[var(--accent)]" />
                <p className="text-xs font-semibold text-[var(--text)]">Retrieved Knowledge</p>
              </div>
              {previewState.retrievedKnowledge?.length ? (
                <div className="space-y-2">
                  {previewState.retrievedKnowledge.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="flex items-center justify-between gap-3 rounded-md bg-[var(--surface-raised)] px-3 py-2 text-[12px]"
                    >
                      <span className="min-w-0 truncate text-[var(--text-muted)]">{chunk.sourceName}</span>
                      <span className="shrink-0 font-semibold text-[var(--text)]">
                        {Math.round(chunk.similarity * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[var(--text-muted)]">No knowledge chunks retrieved yet.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
