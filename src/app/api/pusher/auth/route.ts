import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import { auth } from "@/auth";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { ACTIVE_ORGANIZATION_COOKIE_NAME } from "@/lib/current-company";
import { authorizePusherChannel, pusherOrganizationChannel } from "@/lib/pusher";

export const runtime = "nodejs";

const authRequestSchema = z.object({
  socket_id: z.string().min(1),
  channel_name: z.string().min(1),
});

async function getAuthorizedOrganizationId() {
  const session = await auth();

  if (!session?.user?.id) {
    return null;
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
        return selectedOrganization.id;
      }
    }

    const [firstOrganization] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .orderBy(asc(organizations.name))
      .limit(1);

    return firstOrganization?.id ?? null;
  }

  const [ownedOrganization] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.ownerUserId, session.user.id))
    .limit(1);

  return ownedOrganization?.id ?? null;
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const parsed = authRequestSchema.safeParse({
    socket_id: formData.get("socket_id"),
    channel_name: formData.get("channel_name"),
  });

  if (!parsed.success) {
    return Response.json({ ok: false, error: "Invalid Pusher auth request." }, { status: 400 });
  }

  const organizationId = await getAuthorizedOrganizationId();

  if (!organizationId) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (parsed.data.channel_name !== pusherOrganizationChannel(organizationId)) {
    return Response.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  const authorization = authorizePusherChannel(parsed.data.socket_id, parsed.data.channel_name);

  if (!authorization) {
    return Response.json({ ok: false, error: "Pusher is not configured." }, { status: 503 });
  }

  return Response.json(authorization);
}
