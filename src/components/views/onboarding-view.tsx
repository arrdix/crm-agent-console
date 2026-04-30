"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, Check, Languages, LoaderCircle, Shield, Sparkles } from "lucide-react";
import { createCompany, type CreateCompanyState } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type OnboardingViewProps = {
  userName: string;
};

type FieldName =
  | "name"
  | "defaultLanguage"
  | "brandVoice"
  | "replyInstructions"
  | "conversationRules"
  | "geminiApiKey"
  | "telegramBotToken"
  | "telegramWebhookSecret";

type Step = {
  title: string;
  caption: string;
  fields: FieldName[];
  icon: typeof Bot;
};

const initialState: CreateCompanyState = {
  status: "idle",
  message: "",
};

const steps: Step[] = [
  {
    title: "Company profile",
    caption: "Name and primary reply language.",
    fields: ["name", "defaultLanguage"],
    icon: Bot,
  },
  {
    title: "Brand voice",
    caption: "How the agent should sound.",
    fields: ["brandVoice"],
    icon: Sparkles,
  },
  {
    title: "Reply behavior",
    caption: "Instructions and conversation rules.",
    fields: ["replyInstructions", "conversationRules"],
    icon: Languages,
  },
  {
    title: "Agent credentials",
    caption: "Provider and Telegram credentials.",
    fields: ["geminiApiKey", "telegramBotToken", "telegramWebhookSecret"],
    icon: Shield,
  },
];

const defaults: Record<FieldName, string> = {
  name: "",
  defaultLanguage: "Indonesian",
  brandVoice: "Helpful, concise, and consultative.",
  replyInstructions: "Reply naturally, keep it concise, and ask one useful next question when appropriate.",
  conversationRules:
    "Answer directly when the user asks a clear question. Ask one follow-up question when required information is missing. Do not ask multiple questions at once.",
  geminiApiKey: "",
  telegramBotToken: "",
  telegramWebhookSecret: "",
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-[12px] font-medium text-[var(--text-muted)]">{children}</label>;
}

export function OnboardingView({ userName }: OnboardingViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState(defaults);
  const [state, action, pending] = useActionState(createCompany, initialState);
  const [submitted, setSubmitted] = useState(false);
  const step = steps[stepIndex];
  const StepIcon = step.icon;
  const isLastStep = stepIndex === steps.length - 1;
  const percent = useMemo(() => Math.round(((stepIndex + 1) / steps.length) * 100), [stepIndex]);

  useEffect(() => {
    if (state.status === "success") {
      const timer = window.setTimeout(() => setSubmitted(true), 650);

      return () => window.clearTimeout(timer);
    }
  }, [state.status]);

  function updateValue(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function canContinue() {
    return step.fields.every((field) => values[field].trim().length > 0);
  }

  if (pending || (state.status === "success" && !submitted)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 text-[var(--text)]">
        <section className="w-full max-w-[440px] text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <LoaderCircle className="size-7 animate-spin" />
          </div>
          <h1 className="text-xl font-semibold">Building your agent</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">Creating the company workspace and saving agent behavior.</p>
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[var(--surface-raised)]">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-[var(--accent)]" />
          </div>
        </section>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 text-[var(--text)]">
        <section className="w-full max-w-[440px] text-center">
          <div className="mx-auto mb-5 flex size-16 animate-[pulse_1.4s_ease-in-out_1] items-center justify-center rounded-full border border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]">
            <Check className="size-8" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-semibold">Agent is ready</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{state.message || "Your company console is ready."}</p>
          <Link
            href="/leads"
            className="mt-7 inline-flex h-10 items-center justify-center rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 text-sm font-medium text-[var(--accent)] transition hover:opacity-80"
          >
            Jump to console
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 py-8 text-[var(--text)]">
      <form action={action} className="w-full max-w-[680px] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        {Object.entries(values).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

        <div className="mb-7 flex items-center justify-between gap-4">
          <div>
            <p className="text-[12px] text-[var(--text-muted)]">Welcome, {userName}</p>
            <h1 className="mt-1 text-xl font-semibold">Set up your company</h1>
          </div>
          <div className="text-right text-[12px] text-[var(--text-muted)]">
            Step {stepIndex + 1} of {steps.length}
            <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-[var(--surface-raised)]">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <StepIcon className="size-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">{step.title}</h2>
            <p className="text-[12px] text-[var(--text-muted)]">{step.caption}</p>
          </div>
        </div>

        <div className="space-y-4">
          {step.fields.includes("name") ? (
            <div className="space-y-1.5">
              <FieldLabel>Company name</FieldLabel>
              <input
                value={values.name}
                onChange={(event) => updateValue("name", event.target.value)}
                className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm outline-none transition focus:border-[var(--accent-border)]"
                placeholder="Google"
              />
            </div>
          ) : null}

          {step.fields.includes("defaultLanguage") ? (
            <div className="space-y-1.5">
              <FieldLabel>Default language</FieldLabel>
              <div className="grid grid-cols-2 gap-2">
                {["Indonesian", "English"].map((language) => (
                  <button
                    key={language}
                    type="button"
                    onClick={() => updateValue("defaultLanguage", language)}
                    className={cn(
                      "h-10 rounded-md border px-3 text-sm transition",
                      values.defaultLanguage === language
                        ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-muted)] hover:text-[var(--text)]",
                    )}
                  >
                    {language}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step.fields.includes("brandVoice") ? (
            <div className="space-y-1.5">
              <FieldLabel>Brand voice</FieldLabel>
              <textarea
                value={values.brandVoice}
                onChange={(event) => updateValue("brandVoice", event.target.value)}
                className="min-h-28 w-full resize-none rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}

          {step.fields.includes("replyInstructions") ? (
            <div className="space-y-1.5">
              <FieldLabel>Reply instructions</FieldLabel>
              <textarea
                value={values.replyInstructions}
                onChange={(event) => updateValue("replyInstructions", event.target.value)}
                className="min-h-24 w-full resize-none rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}

          {step.fields.includes("conversationRules") ? (
            <div className="space-y-1.5">
              <FieldLabel>Conversation rules</FieldLabel>
              <textarea
                value={values.conversationRules}
                onChange={(event) => updateValue("conversationRules", event.target.value)}
                className="min-h-28 w-full resize-none rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}

          {step.fields.includes("geminiApiKey") ? (
            <div className="space-y-1.5">
              <FieldLabel>Gemini API key</FieldLabel>
              <input
                value={values.geminiApiKey}
                onChange={(event) => updateValue("geminiApiKey", event.target.value)}
                type="password"
                className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}

          {step.fields.includes("telegramBotToken") ? (
            <div className="space-y-1.5">
              <FieldLabel>Telegram bot token</FieldLabel>
              <input
                value={values.telegramBotToken}
                onChange={(event) => updateValue("telegramBotToken", event.target.value)}
                type="password"
                className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}

          {step.fields.includes("telegramWebhookSecret") ? (
            <div className="space-y-1.5">
              <FieldLabel>Telegram webhook secret</FieldLabel>
              <input
                value={values.telegramWebhookSecret}
                onChange={(event) => updateValue("telegramWebhookSecret", event.target.value)}
                type="password"
                className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm outline-none transition focus:border-[var(--accent-border)]"
              />
            </div>
          ) : null}
        </div>

        {state.status === "error" ? (
          <div className="mt-5 rounded-md border border-[var(--error-soft)] bg-[var(--error-soft)] px-3 py-2 text-sm text-[var(--error)]">
            {state.message}
          </div>
        ) : null}

        <div className="mt-7 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            icon={<ArrowLeft className="size-4" />}
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
            className="h-10 px-3 text-sm"
          >
            Back
          </Button>

          {isLastStep ? (
            <Button type="submit" disabled={!canContinue()} loading={pending} className="h-10 px-4 text-sm">
              Build agent
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!canContinue()}
              onClick={() => setStepIndex((current) => Math.min(steps.length - 1, current + 1))}
              className="h-10 px-4 text-sm"
            >
              Continue
              <ArrowRight className="size-4" />
            </Button>
          )}
        </div>
      </form>
    </main>
  );
}
