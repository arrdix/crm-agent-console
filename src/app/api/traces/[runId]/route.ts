import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { ACTIVE_ORGANIZATION_COOKIE_NAME } from "@/lib/current-company";
import { getPipelineTraceRunForOrganization } from "@/lib/pipeline-traces";

export const runtime = "nodejs";

async function getActiveOrganizationId() {
  const session = await auth();

  if (!session?.user?.id) {
    return { status: "unauthorized" as const };
  }

  const db = requireDb();

  if (session.user.role === "superadmin") {
    const selectedOrganizationId = (await cookies()).get(ACTIVE_ORGANIZATION_COOKIE_NAME)?.value;

    if (selectedOrganizationId) {
      const [selectedOrganization] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.id, selectedOrganizationId))
        .limit(1);

      if (selectedOrganization) {
        return { status: "ok" as const, organizationId: selectedOrganization.id };
      }
    }

    const [firstOrganization] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .orderBy(asc(organizations.name))
      .limit(1);

    return firstOrganization
      ? { status: "ok" as const, organizationId: firstOrganization.id }
      : { status: "not_found" as const };
  }

  const [ownedOrganization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.ownerUserId, session.user.id))
    .limit(1);

  return ownedOrganization
    ? { status: "ok" as const, organizationId: ownedOrganization.id }
    : { status: "not_found" as const };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const organizationResult = await getActiveOrganizationId();

  if (organizationResult.status === "unauthorized") {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (organizationResult.status === "not_found") {
    return Response.json({ ok: false, error: "Organization not found." }, { status: 404 });
  }

  const { runId } = await params;
  const run = await getPipelineTraceRunForOrganization(organizationResult.organizationId, runId);

  if (!run) {
    return Response.json({ ok: false, error: "Trace run not found." }, { status: 404 });
  }

  return Response.json({ ok: true, run }, { headers: { "Cache-Control": "no-store" } });
}
