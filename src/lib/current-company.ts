import "server-only";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";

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

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin");
  }

  return user;
}

export async function requireCurrentOrganization() {
  const user = await requireCurrentUser();
  const organization = await getOwnedOrganization(user.id);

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

  const organization = await getOwnedOrganization(user.id);

  return organization ? "/dashboard" : "/onboarding";
}
