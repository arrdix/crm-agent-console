import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireCurrentOrganization } from "@/lib/current-company";

export default async function DashboardGroupLayout({ children }: { children: ReactNode }) {
  const { organization, user } = await requireCurrentOrganization();

  async function signOutUser() {
    "use server";

    await signOut({ redirectTo: "/signin" });
  }

  return (
    <DashboardShell
      action={signOutUser}
      organization={{ name: organization.name }}
      user={{ name: user.name, email: user.email }}
    >
      {children}
    </DashboardShell>
  );
}
