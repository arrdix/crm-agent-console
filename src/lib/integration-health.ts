import "server-only";

import { requireDb } from "@/db/require-db";
import { integrationHealthEvents } from "@/db/schema";

const MAX_ERROR_SUMMARY_LENGTH = 500;
const MAX_METADATA_STRING_LENGTH = 240;

type RecordIntegrationHealthEventInput = {
  organizationId: string;
  service: string;
  operation: string;
  status: "success" | "failed";
  errorSummary?: string;
  metadata?: Record<string, unknown>;
  checkedAt?: Date;
};

function truncate(value: string | undefined, maxLength: number) {
  if (!value) {
    return undefined;
  }

  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

function sanitizeMetadataValue(value: unknown): unknown {
  if (typeof value === "string") {
    return truncate(value, MAX_METADATA_STRING_LENGTH);
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeMetadataValue);
  }

  if (value && typeof value === "object") {
    return sanitizeMetadata(value as Record<string, unknown>);
  }

  return value;
}

function sanitizeMetadata(metadata: Record<string, unknown> | undefined) {
  if (!metadata) {
    return {};
  }

  return Object.fromEntries(Object.entries(metadata).map(([key, value]) => [key, sanitizeMetadataValue(value)]));
}

function isMissingRelationError(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  if ("code" in error && error.code === "42P01") {
    return true;
  }

  if ("cause" in error) {
    return isMissingRelationError(error.cause);
  }

  return false;
}

export async function recordIntegrationHealthEvent(input: RecordIntegrationHealthEventInput) {
  try {
    await requireDb().insert(integrationHealthEvents).values({
      organizationId: input.organizationId,
      service: input.service,
      operation: input.operation,
      status: input.status,
      errorSummary: truncate(input.errorSummary, MAX_ERROR_SUMMARY_LENGTH),
      metadata: sanitizeMetadata(input.metadata),
      checkedAt: input.checkedAt ?? new Date(),
    });
  } catch (error) {
    if (isMissingRelationError(error)) {
      console.warn("Integration health events table is unavailable; skipping health event recording.");

      return;
    }

    throw error;
  }
}
