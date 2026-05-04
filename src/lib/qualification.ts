import type { Tone } from "@/lib/mock-data";

export const qualificationPillars = ["intent", "budget", "timeline", "authority"] as const;

export type QualificationPillar = (typeof qualificationPillars)[number];
export type QualificationPillarState = "unknown" | "identified" | "negated";
export type QualificationStatus = "new" | "cold" | "medium_intent" | "high_intent" | "closing";
export type QualificationIntentBucket = "zero" | "low" | "qualified" | "high";

export type QualificationPillarSummary = {
  state: QualificationPillarState;
  value: string | null;
  evidence: string | null;
  updatedAt: string | null;
};

export type QualificationSummary = Record<QualificationPillar, QualificationPillarSummary> & {
  unlockedPillars: number;
  lastEvaluationReason: string;
  legacyStatus?: string;
};

export type QualificationResult = {
  intentScore: number;
  qualificationStatus: QualificationStatus;
  unlockedPillars: number;
};

export const emptyQualificationSummary: QualificationSummary = {
  intent: { state: "unknown", value: null, evidence: null, updatedAt: null },
  budget: { state: "unknown", value: null, evidence: null, updatedAt: null },
  timeline: { state: "unknown", value: null, evidence: null, updatedAt: null },
  authority: { state: "unknown", value: null, evidence: null, updatedAt: null },
  unlockedPillars: 0,
  lastEvaluationReason: "No qualification information has been established yet.",
};

function isPillarSummary(value: unknown): value is QualificationPillarSummary {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<QualificationPillarSummary>;

  return candidate.state === "unknown" || candidate.state === "identified" || candidate.state === "negated";
}

export function normalizeQualificationSummary(value: unknown): QualificationSummary {
  const source = value && typeof value === "object" ? (value as Partial<QualificationSummary>) : {};
  const summary: QualificationSummary = {
    ...emptyQualificationSummary,
    lastEvaluationReason:
      typeof source.lastEvaluationReason === "string"
        ? source.lastEvaluationReason
        : emptyQualificationSummary.lastEvaluationReason,
  };

  if (typeof source.legacyStatus === "string") {
    summary.legacyStatus = source.legacyStatus;
  }

  for (const pillar of qualificationPillars) {
    const candidate = source[pillar];

    summary[pillar] = isPillarSummary(candidate)
      ? {
          state: candidate.state,
          value: typeof candidate.value === "string" ? candidate.value : null,
          evidence: typeof candidate.evidence === "string" ? candidate.evidence : null,
          updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : null,
        }
      : emptyQualificationSummary[pillar];
  }

  summary.unlockedPillars = countUnlockedPillars(summary);

  return summary;
}

export function countUnlockedPillars(summary: Pick<QualificationSummary, QualificationPillar>) {
  return qualificationPillars.filter((pillar) => summary[pillar].state === "identified").length;
}

export function deriveQualification(summaryInput: unknown, hasUserMessage = false): QualificationResult {
  const summary = normalizeQualificationSummary(summaryInput);
  const unlockedPillars = countUnlockedPillars(summary);

  if (unlockedPillars >= 4) {
    return { qualificationStatus: "high_intent", intentScore: 95, unlockedPillars };
  }

  if (unlockedPillars >= 3) {
    return { qualificationStatus: "high_intent", intentScore: 80, unlockedPillars };
  }

  if (unlockedPillars >= 2) {
    return { qualificationStatus: "medium_intent", intentScore: 50, unlockedPillars };
  }

  if (unlockedPillars >= 1 || hasUserMessage) {
    return { qualificationStatus: "cold", intentScore: 10, unlockedPillars };
  }

  return { qualificationStatus: "new", intentScore: 0, unlockedPillars };
}

export function qualificationStatusLabel(status: QualificationStatus) {
  const labels: Record<QualificationStatus, string> = {
    new: "New",
    cold: "Cold",
    medium_intent: "Medium Intent",
    high_intent: "High Intent",
    closing: "Closing",
  };

  return labels[status];
}

export function qualificationStatusTone(status: QualificationStatus): Tone {
  const tones: Record<QualificationStatus, Tone> = {
    new: "muted",
    cold: "muted",
    medium_intent: "blue",
    high_intent: "accent",
    closing: "success",
  };

  return tones[status];
}

export function qualificationStatusIntentBucket(status: QualificationStatus): QualificationIntentBucket {
  const buckets: Record<QualificationStatus, QualificationIntentBucket> = {
    new: "zero",
    cold: "low",
    medium_intent: "qualified",
    high_intent: "high",
    closing: "high",
  };

  return buckets[status];
}

export function qualificationStatusColor(status: QualificationStatus) {
  const colors: Record<
    QualificationIntentBucket,
    {
      backgroundColor: string;
      textColor: string;
      borderColor: string;
      progressColor: string;
    }
  > = {
    zero: {
      backgroundColor: "var(--surface-raised)",
      textColor: "var(--text-muted)",
      borderColor: "var(--border-strong)",
      progressColor: "var(--border-strong)",
    },
    low: {
      backgroundColor: "color-mix(in srgb, var(--accent) 6%, var(--surface-raised))",
      textColor: "color-mix(in srgb, var(--accent) 24%, var(--border-strong))",
      borderColor: "color-mix(in srgb, var(--accent) 24%, var(--border-strong))",
      progressColor: "color-mix(in srgb, var(--accent) 24%, var(--border-strong))",
    },
    qualified: {
      backgroundColor: "color-mix(in srgb, var(--accent) 18%, var(--surface-raised))",
      textColor: "color-mix(in srgb, var(--accent) 72%, var(--border-strong))",
      borderColor: "color-mix(in srgb, var(--accent) 72%, var(--border-strong))",
      progressColor: "color-mix(in srgb, var(--accent) 72%, var(--border-strong))",
    },
    high: {
      backgroundColor: "var(--accent-soft)",
      textColor: "var(--accent)",
      borderColor: "var(--accent-border)",
      progressColor: "var(--accent)",
    },
  };

  return colors[qualificationStatusIntentBucket(status)];
}
