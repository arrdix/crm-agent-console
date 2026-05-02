import type { ReactNode } from "react";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { signOut } from "@/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  const { organization, user } = await requireCurrentOrganization();

  async function signOutUser() {
    "use server";

    await signOut({ redirectTo: "/signin" });
  }

  async function toggleAgentOnline() {
    "use server";

    const { organization: currentOrganization } = await requireCurrentOrganization();

    await requireDb()
      .update(organizations)
      .set({
        isAgentOnline: !currentOrganization.isAgentOnline,
        updatedAt: sql`now()`,
      })
      .where(eq(organizations.id, currentOrganization.id));

    revalidatePath("/", "layout");
  }

  return (
    <DashboardShell
      action={signOutUser}
      toggleAgentOnlineAction={toggleAgentOnline}
      organization={{ name: organization.name, isAgentOnline: organization.isAgentOnline }}
      user={{ name: user.name, email: user.email }}
    >
      {children}
    </DashboardShell>
  );
}
