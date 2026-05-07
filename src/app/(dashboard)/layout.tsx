import type { ReactNode } from "react";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { signOut } from "@/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireDb } from "@/db/require-db";
import {
  documentTemplates,
  knowledgeVault,
  messagingConnections,
  organizations as organizationsTable,
} from "@/db/schema";
import {
  ACTIVE_ORGANIZATION_COOKIE_NAME,
  getAllOrganizations,
  getOrganizationById,
  requireCurrentOrganization,
  requireCurrentUser,
} from "@/lib/current-company";
import {
  canEnableAgentOnline,
  isOrganizationProfileComplete,
} from "@/lib/dashboard";

async function getCanEnableAgentOnline(organization: typeof organizationsTable.$inferSelect) {
  const db = requireDb();
  const [knowledgeRows, templateRows, connectedMessagingRows] = await Promise.all([
    db
      .select({ id: knowledgeVault.id })
      .from(knowledgeVault)
      .where(eq(knowledgeVault.organizationId, organization.id))
      .limit(1),
    db
      .select({ id: documentTemplates.id })
      .from(documentTemplates)
      .where(eq(documentTemplates.organizationId, organization.id))
      .limit(1),
    db
      .select({ id: messagingConnections.id })
      .from(messagingConnections)
      .where(
        and(
          eq(messagingConnections.organizationId, organization.id),
          eq(messagingConnections.status, "connected"),
        ),
      )
      .limit(1),
  ]);

  return canEnableAgentOnline({
    profileComplete: isOrganizationProfileComplete(organization),
    hasMessagingConnection: connectedMessagingRows.length > 0,
    knowledgeSourceCount: knowledgeRows.length,
    hasTemplate: templateRows.length > 0,
  });
}

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  const { organization, user } = await requireCurrentOrganization();
  const [organizationOptions, canTurnAgentOnline] = await Promise.all([
    user.role === "superadmin" ? getAllOrganizations() : Promise.resolve([]),
    getCanEnableAgentOnline(organization),
  ]);

  async function signOutUser() {
    "use server";

    (await cookies()).delete(ACTIVE_ORGANIZATION_COOKIE_NAME);
    await signOut({ redirectTo: "/signin" });
  }

  async function toggleAgentOnline() {
    "use server";

    const { organization: currentOrganization } = await requireCurrentOrganization();
    const shouldTurnOnline = !currentOrganization.isAgentOnline;

    if (shouldTurnOnline && !(await getCanEnableAgentOnline(currentOrganization))) {
      throw new Error("Complete the four onboarding checks before turning the AI Agent online.");
    }

    await requireDb()
      .update(organizationsTable)
      .set({
        isAgentOnline: shouldTurnOnline,
        hasCompletedOnboarding: shouldTurnOnline,
        updatedAt: sql`now()`,
      })
      .where(eq(organizationsTable.id, currentOrganization.id));

    revalidatePath("/", "layout");
  }

  async function switchOrganization(formData: FormData) {
    "use server";

    const currentUser = await requireCurrentUser();

    if (currentUser.role !== "superadmin") {
      throw new Error("Unauthorized");
    }

    const organizationId = formData.get("organizationId");

    if (typeof organizationId !== "string") {
      throw new Error("Invalid organization");
    }

    const selectedOrganization = await getOrganizationById(organizationId);

    if (!selectedOrganization) {
      throw new Error("Invalid organization");
    }

    (await cookies()).set(ACTIVE_ORGANIZATION_COOKIE_NAME, selectedOrganization.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    revalidatePath("/", "layout");
  }

  return (
    <DashboardShell
      action={signOutUser}
      toggleAgentOnlineAction={toggleAgentOnline}
      switchOrganizationAction={switchOrganization}
      organization={{ id: organization.id, name: organization.name, isAgentOnline: organization.isAgentOnline }}
      organizationOptions={organizationOptions.map((option) => ({ id: option.id, name: option.name }))}
      canTurnAgentOnline={canTurnAgentOnline}
      user={{ name: user.name, email: user.email, role: user.role }}
    >
      {children}
    </DashboardShell>
  );
}
