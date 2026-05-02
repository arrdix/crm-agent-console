"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, Check, Languages, LoaderCircle, Shield, Sparkles } from "lucide-react";
import { createCompany, type CreateCompanyState } from "@/app/onboarding/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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
          <Progress value={66} className="mt-6 h-1.5 bg-[var(--surface-raised)]" indicatorClassName="animate-pulse" />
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
          <Button asChild size="lg" className="mt-7">
            <Link href="/dashboard">Jump to console</Link>
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-5 py-8 text-[var(--text)]">
      <Card as="form" action={action} className="w-full max-w-[680px] p-6">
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
            <Progress value={percent} className="mt-2 h-1.5 w-28 bg-[var(--surface-raised)]" />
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
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Company name</Label>
              <Input
                value={values.name}
                onChange={(event) => updateValue("name", event.target.value)}
                placeholder="Google"
              />
            </Field>
          ) : null}

          {step.fields.includes("defaultLanguage") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Default language</Label>
              <ToggleGroup
                type="single"
                value={values.defaultLanguage}
                onValueChange={(language) => {
                  if (language) {
                    updateValue("defaultLanguage", language)
                  }
                }}
                className="grid grid-cols-2"
              >
                {["Indonesian", "English"].map((language) => (
                  <ToggleGroupItem
                    key={language}
                    value={language}
                  >
                    {language}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
          ) : null}

          {step.fields.includes("brandVoice") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Brand voice</Label>
              <Textarea
                value={values.brandVoice}
                onChange={(event) => updateValue("brandVoice", event.target.value)}
                className="min-h-28"
              />
            </Field>
          ) : null}

          {step.fields.includes("replyInstructions") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Reply instructions</Label>
              <Textarea
                value={values.replyInstructions}
                onChange={(event) => updateValue("replyInstructions", event.target.value)}
                className="min-h-24"
              />
            </Field>
          ) : null}

          {step.fields.includes("conversationRules") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Conversation rules</Label>
              <Textarea
                value={values.conversationRules}
                onChange={(event) => updateValue("conversationRules", event.target.value)}
                className="min-h-28"
              />
            </Field>
          ) : null}

          {step.fields.includes("geminiApiKey") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Gemini API key</Label>
              <Input
                value={values.geminiApiKey}
                onChange={(event) => updateValue("geminiApiKey", event.target.value)}
                type="password"
              />
            </Field>
          ) : null}

          {step.fields.includes("telegramBotToken") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Telegram bot token</Label>
              <Input
                value={values.telegramBotToken}
                onChange={(event) => updateValue("telegramBotToken", event.target.value)}
                type="password"
              />
            </Field>
          ) : null}

          {step.fields.includes("telegramWebhookSecret") ? (
            <Field>
              <Label className="text-[12px] font-medium text-[var(--text-muted)]">Telegram webhook secret</Label>
              <Input
                value={values.telegramWebhookSecret}
                onChange={(event) => updateValue("telegramWebhookSecret", event.target.value)}
                type="password"
              />
            </Field>
          ) : null}
        </div>

        {state.status === "error" ? (
          <Alert variant="destructive" className="mt-5">{state.message}</Alert>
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
      </Card>
    </main>
  );
}
