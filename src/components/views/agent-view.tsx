"use client";

import { Bot, Database, Eye, FileText, Languages, Play, Save, SlidersHorizontal } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  previewAgentReply,
  saveAgentSettings,
  type PreviewAgentReplyState,
  type SaveAgentSettingsState,
} from "@/app/(dashboard)/agent/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel as FieldLabelRoot } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { SectionHeader } from "@/components/ui/section-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { organizations } from "@/db/schema";
import { defaultAgentInboundMessage } from "@/lib/agent-defaults";
import type { OfferingData } from "@/lib/pdf/offering";

const initialSaveState: SaveAgentSettingsState = {
  status: "idle",
  message: "",
};

const initialPreviewState: PreviewAgentReplyState = {
  status: "idle",
  message: "",
  retrievedKnowledge: [],
};

type AgentViewProps = {
  organization: typeof organizations.$inferSelect;
};

type PdfTemplate = {
  id: string;
  title: string;
  description: string;
  mockData: OfferingData;
};

const pdfTemplates: PdfTemplate[] = [
  {
    id: "product-offering-letter",
    title: "Product Offering Letter",
    description: "Generated sales offer letter with product pricing and terms.",
    mockData: {
      customer: {
        name: "Bapak Andi Saputra",
        company: "PT Nusantara Retail Sejahtera",
      },
      meta: {
        offerId: "OFF-PREVIEW-001",
        date: "2026-05-02",
        validUntil: "2026-05-16",
      },
      items: [
        {
          id: "MG300-ACCESS",
          name: "Paket Akses Pintu Solution MG300",
          description: "Paket akses pintu untuk kebutuhan kontrol masuk harian dengan setup yang sederhana.",
          specs: [
            "Standalone tanpa komputer",
            "Mendukung kartu dan PIN",
          ],
          quantity: 2,
          unitPrice: 1850000,
          imageUrl: "",
        },
        {
          id: "INSTALL-DOOR",
          name: "Instalasi Akses Pintu + Pelatihan Penggunaan",
          description: "Paket instalasi on-site yang mencakup pemasangan perangkat dan sesi pelatihan singkat.",
          specs: [
            "Termasuk transport dan akomodasi",
            "Pelatihan penggunaan untuk operator",
          ],
          quantity: 1,
          unitPrice: 675000,
          imageUrl: "",
        },
      ],
      totalAmount: 4375000,
      notes:
        "Harga berlaku sampai 16 Mei 2026\nTidak termasuk pekerjaan sipil\nGaransi 1 Tahun untuk perangkat utama\nHarga belum termasuk PPN",
      agentName: "Zenith Technology",
    },
  },
];

function FieldLabel({ label, detail }: { label: string; detail: string }) {
  return (
    <FieldLabelRoot className="mb-2">
      <Label>{label}</Label>
      <FieldDescription>{detail}</FieldDescription>
    </FieldLabelRoot>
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
  const [testMessage, setTestMessage] = useState(defaultAgentInboundMessage);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [saveIntent, setSaveIntent] = useState<"settings" | "preview" | null>(null);
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PdfTemplate | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");
  const [pdfPreviewStatus, setPdfPreviewStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [pdfPreviewError, setPdfPreviewError] = useState("");

  async function saveAgentSettingsAndMaybePreview(
    previousState: SaveAgentSettingsState,
    formData: FormData,
  ) {
    const result = await saveAgentSettings(previousState, formData);

    if (result.status === "success") {
      router.refresh();

      if (formData.get("saveIntent") === "preview") {
        setPreviewDialogOpen(true);
      }
    }

    return result;
  }

  const [saveState, saveAction, isSaving] = useActionState(saveAgentSettingsAndMaybePreview, initialSaveState);
  const [previewState, previewAction, isPreviewing] = useActionState(previewAgentReply, initialPreviewState);
  const [showSaveLoading, startSaveLoading] = useMinimumLoading(isSaving);
  const [showPreviewLoading, startPreviewLoading] = useMinimumLoading(isPreviewing);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }
    };
  }, [pdfPreviewUrl]);

  function handleSaveSubmit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent = submitter instanceof HTMLButtonElement && submitter.value === "preview" ? "preview" : "settings";

    setSaveIntent(intent);
    startSaveLoading();
  }

  async function openPdfPreview(template: PdfTemplate) {
    setSelectedTemplate(template);
    setPdfPreviewOpen(true);
    setPdfPreviewStatus("loading");
    setPdfPreviewError("");

    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
      setPdfPreviewUrl("");
    }

    try {
      const response = await fetch("/api/offering-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(template.mockData),
      });

      if (!response.ok) {
        throw new Error("PDF preview could not be generated.");
      }

      const pdfBlob = await response.blob();
      const nextPreviewUrl = URL.createObjectURL(pdfBlob);

      setPdfPreviewUrl(nextPreviewUrl);
      setPdfPreviewStatus("success");
    } catch (error) {
      setPdfPreviewStatus("error");
      setPdfPreviewError(error instanceof Error ? error.message : "PDF preview could not be generated.");
    }
  }

  return (
    <>
      <div className="h-full overflow-auto px-7 py-6">
        <div className="mb-5">
          <h2 className="text-[14px] font-semibold text-[var(--text)]">Agent</h2>
          <p className="mt-0.5 text-[12px] font-medium text-[var(--text-muted)]">AI personality · Reply preview</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(340px,2fr)]">
          <Card className="p-5">
            <SectionHeader
              title="Agent Personality"
              subtitle="Organization-level behavior for Telegram replies"
              action={<SlidersHorizontal className="size-4 text-[var(--accent)]" />}
            />

            <form action={saveAction} className="space-y-5" onSubmit={handleSaveSubmit}>
              <input type="hidden" name="organizationId" value={organization.id} />

              <Field>
                <FieldLabel label="Brand Voice" detail="How the agent should sound" />
                <Textarea
                  name="brandVoice"
                  value={brandVoice}
                  onChange={(event) => setBrandVoice(event.target.value)}
                  rows={4}
                  className="text-xs"
                />
              </Field>

              <Field>
                <FieldLabel label="Reply Instructions" detail="Formatting and response style" />
                <Textarea
                  name="replyInstructions"
                  value={replyInstructions}
                  onChange={(event) => setReplyInstructions(event.target.value)}
                  rows={5}
                  className="text-xs"
                />
              </Field>

              <Field>
                <FieldLabel label="Conversation Rules" detail="When to answer, ask, or qualify" />
                <Textarea
                  name="conversationRules"
                  value={conversationRules}
                  onChange={(event) => setConversationRules(event.target.value)}
                  rows={6}
                  className="text-xs"
                />
              </Field>

              <Field>
                <FieldLabel label="Default Language" detail="Fixed language for every reply" />
                <div className="relative">
                  <Languages className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <Select
                    name="defaultLanguage"
                    value={defaultLanguage}
                    onValueChange={setDefaultLanguage}
                  >
                    <SelectTrigger className="h-auto py-2 pl-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Indonesian">Indonesian</SelectItem>
                      <SelectItem value="English">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </Field>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <MessageLine state={saveState} />
                <div className="ml-auto flex items-center gap-2">
                  <Button
                    type="submit"
                    name="saveIntent"
                    value="settings"
                    loading={showSaveLoading && saveIntent === "settings"}
                    icon={<Save className="size-3.5" />}
                    variant="outline"
                  >
                    Save Settings
                  </Button>
                  <Button
                    type="submit"
                    name="saveIntent"
                    value="preview"
                    loading={showSaveLoading && saveIntent === "preview"}
                    icon={<Play className="size-3.5" />}
                  >
                    Save & Preview
                  </Button>
                </div>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <SectionHeader
              title="Agent Document Templates"
              subtitle="Available customer documents"
              action={<FileText className="size-4 text-[var(--accent)]" />}
            />

            <div className="space-y-3">
              {pdfTemplates.map((template) => (
                <div
                  key={template.id}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-xs font-semibold text-[var(--text)]">{template.title}</h3>
                      <p className="mt-1 text-[12px] leading-5 text-[var(--text-muted)]">{template.description}</p>
                    </div>
                    <span className="flex h-6 min-w-9 shrink-0 items-center justify-center rounded bg-[var(--error-soft)] text-[10px] font-extrabold text-[var(--error)]">
                      PDF
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-3 border-t border-[var(--border)] pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      icon={<Eye className="size-3.5" />}
                      onClick={() => void openPdfPreview(template)}
                    >
                      Preview
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-[820px] p-0">
          <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
            <DialogHeader className="pr-8">
              <DialogTitle>Save & Preview</DialogTitle>
              <DialogDescription>Test the saved AI personality against a sample inbound Telegram message.</DialogDescription>
            </DialogHeader>
          </div>

          <div className="max-h-[calc(min(88vh,760px)-82px)] overflow-y-auto p-5">
            <form action={previewAction} className="space-y-4" onSubmit={startPreviewLoading}>
              <input type="hidden" name="organizationId" value={organization.id} />
              <input type="hidden" name="brandVoice" value={brandVoice} />
              <input type="hidden" name="replyInstructions" value={replyInstructions} />
              <input type="hidden" name="conversationRules" value={conversationRules} />
              <input type="hidden" name="defaultLanguage" value={defaultLanguage} />

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Bot className="size-3.5 text-[var(--accent)]" />
                      <h3 className="text-xs font-semibold text-[var(--text)]">Test Prompt</h3>
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">Preview the next reply without writing CRM data.</p>
                  </div>
                </div>

                <FieldLabel label="Inbound Message" detail="Saved settings are included" />
                <Textarea
                  name="testMessage"
                  value={testMessage}
                  onChange={(event) => setTestMessage(event.target.value)}
                  rows={2}
                  className="min-h-[72px] resize-y text-xs"
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <MessageLine state={previewState} />
                  <Button type="submit" loading={showPreviewLoading} icon={<Play className="size-3.5" />} className="ml-auto">
                    Preview
                  </Button>
                </div>
              </div>
            </form>

            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Play className="size-3.5 text-[var(--accent)]" />
                    <h3 className="text-xs font-semibold text-[var(--text)]">Preview Reply</h3>
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">Gemini response using vault retrieval.</p>
                </div>
              </div>

              {previewState.warning ? (
                <p className="mb-3 rounded-md border border-[color:var(--warn)]/15 bg-[var(--warn-soft)] px-3 py-2 text-[12px] text-[var(--warn)]">
                  {previewState.warning}
                </p>
              ) : null}
              <div className="min-h-[72px] rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-4 text-xs leading-5 text-[var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
                {previewState.replyText ? (
                  <p className="whitespace-pre-wrap">{previewState.replyText}</p>
                ) : (
                  <div className="flex min-h-10 items-center justify-center text-center">
                    <p className="max-w-[280px] text-[12px] leading-5 text-[var(--text-muted)]">
                      Run a preview to see the generated Telegram reply.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t border-[var(--border)] pt-4">
                <div className="mb-2 flex items-center gap-2">
                  <Database className="size-3.5 text-[var(--accent)]" />
                  <p className="text-xs font-semibold text-[var(--text)]">Retrieved Knowledge</p>
                </div>
                {previewState.retrievedKnowledge?.length ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {previewState.retrievedKnowledge.map((chunk) => (
                      <div
                        key={chunk.id}
                        className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-[12px]"
                      >
                        <span className="min-w-0 truncate text-[var(--text-muted)]">{chunk.sourceName}</span>
                        <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-semibold text-[var(--accent)]">
                          {Math.round(chunk.similarity * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12px] text-[var(--text-muted)]">No knowledge chunks retrieved yet.</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Sheet open={pdfPreviewOpen} onOpenChange={setPdfPreviewOpen}>
        <SheetContent className="w-[min(92vw,780px)] gap-0 p-0 sm:max-w-[780px]">
          <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-4">
            <SheetHeader className="pr-8">
              <SheetTitle>{selectedTemplate?.title ?? "PDF Preview"}</SheetTitle>
              <SheetDescription>Preview generated with mock customer and product data.</SheetDescription>
            </SheetHeader>
          </div>

          <div className="min-h-0 flex-1 bg-[var(--surface)] p-4">
            {pdfPreviewStatus === "loading" ? (
              <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] text-center">
                <p className="text-[12px] text-[var(--text-muted)]">Generating PDF preview...</p>
              </div>
            ) : null}

            {pdfPreviewStatus === "error" ? (
              <div className="flex h-full min-h-[480px] items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-center">
                <div>
                  <FileText className="mx-auto mb-3 size-6 text-[var(--error)]" />
                  <p className="text-xs font-semibold text-[var(--text)]">Unable to generate preview</p>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">{pdfPreviewError}</p>
                </div>
              </div>
            ) : null}

            {pdfPreviewStatus === "success" && pdfPreviewUrl ? (
              <iframe
                title={`${selectedTemplate?.title ?? "PDF"} preview`}
                src={pdfPreviewUrl}
                className="h-full min-h-[calc(100vh-104px)] w-full rounded-md border border-[var(--border)] bg-white"
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
