import { and, asc, desc, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { requireDb } from "@/db/require-db";
import { leads, messages, organizations } from "@/db/schema";
import { ACTIVE_ORGANIZATION_COOKIE_NAME } from "@/lib/current-company";

export const runtime = "nodejs";

const MAX_NOTIFICATIONS = 10;
const EMPTY_CURSOR_ID = "00000000-0000-0000-0000-000000000000";

type Cursor = {
  createdAtSql: string;
  id: string;
};

function cursorFor(row: { createdAtSql: string; id: string }) {
  return `${row.createdAtSql}|${row.id}`;
}

function parseCursor(value: string | null): Cursor | null {
  if (!value) {
    return null;
  }

  const [createdAtSql, id] = value.split("|");

  if (!createdAtSql || !id) {
    return null;
  }

  return { createdAtSql, id };
}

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

export async function GET(request: Request) {
  const organizationResult = await getActiveOrganizationId();

  if (organizationResult.status === "unauthorized") {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (organizationResult.status === "not_found") {
    return Response.json({ ok: false, error: "Organization not found." }, { status: 404 });
  }

  const cursor = parseCursor(new URL(request.url).searchParams.get("cursor"));
  const db = requireDb();
  const cursorTimestamp = sql<string>`to_char(${messages.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

  if (!cursor) {
    const [latestMessage] = await db
      .select({ id: messages.id, createdAtSql: cursorTimestamp })
      .from(messages)
      .where(and(eq(messages.organizationId, organizationResult.organizationId), eq(messages.sender, "user")))
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(1);

    return Response.json(
      {
        ok: true,
        cursor: latestMessage ? cursorFor(latestMessage) : cursorFor({ createdAtSql: new Date().toISOString(), id: EMPTY_CURSOR_ID }),
        notifications: [],
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const rows = await db
    .select({
      id: messages.id,
      content: messages.content,
      createdAt: messages.createdAt,
      createdAtSql: cursorTimestamp,
      leadName: leads.name,
    })
    .from(messages)
    .leftJoin(leads, eq(leads.id, messages.leadId))
    .where(
      and(
        eq(messages.organizationId, organizationResult.organizationId),
        eq(messages.sender, "user"),
        sql`(${messages.createdAt}, ${messages.id}) > (${cursor.createdAtSql}::timestamptz, ${cursor.id}::uuid)`,
      ),
    )
    .orderBy(asc(messages.createdAt), asc(messages.id))
    .limit(MAX_NOTIFICATIONS);

  const latestRow = rows.at(-1);

  return Response.json(
    {
      ok: true,
      cursor: latestRow ? cursorFor(latestRow) : cursorFor(cursor),
      notifications: rows.map((row) => ({
        id: row.id,
        leadName: row.leadName,
        preview: row.content,
        createdAt: row.createdAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
