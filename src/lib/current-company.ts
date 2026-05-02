import "server-only";

import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";

export const ACTIVE_ORGANIZATION_COOKIE_NAME = "aura-active-organization-id";

const organizationIdSchema = z.string().uuid();

export async function getCurrentUser() {
  const session = await auth();

  return session?.user?.id ? session.user : null;
}

export async function getOwnedOrganization(userId: string) {
  const db = requireDb();
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.ownerUserId, userId))
    .limit(1);

  return organization ?? null;
}

export async function getOrganizationById(organizationId: string) {
  const parsedOrganizationId = organizationIdSchema.safeParse(organizationId);

  if (!parsedOrganizationId.success) {
    return null;
  }

  const db = requireDb();
  const [organization] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, parsedOrganizationId.data))
    .limit(1);

  return organization ?? null;
}

export async function getAllOrganizations() {
  return requireDb().select().from(organizations).orderBy(asc(organizations.name));
}

async function getFirstOrganization() {
  const [organization] = await requireDb().select().from(organizations).orderBy(asc(organizations.name)).limit(1);

  return organization ?? null;
}

async function getSuperadminOrganization() {
  const selectedOrganizationId = (await cookies()).get(ACTIVE_ORGANIZATION_COOKIE_NAME)?.value;

  if (selectedOrganizationId) {
    const selectedOrganization = await getOrganizationById(selectedOrganizationId);

    if (selectedOrganization) {
      return selectedOrganization;
    }
  }

  return getFirstOrganization();
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  return user;
}

export async function requireCurrentOrganization() {
  const user = await requireCurrentUser();
  const organization = user.role === "superadmin" ? await getSuperadminOrganization() : await getOwnedOrganization(user.id);

  if (!organization) {
    redirect("/onboarding");
  }

  return { user, organization };
}

export async function getPostSignInPath() {
  const user = await getCurrentUser();

  if (!user) {
    return "/signin";
  }

  const organization = user.role === "superadmin" ? await getSuperadminOrganization() : await getOwnedOrganization(user.id);

  return organization ? "/dashboard" : "/onboarding";
}
