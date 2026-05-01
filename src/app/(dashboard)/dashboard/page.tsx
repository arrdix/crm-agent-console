import { connection } from "next/server";
import { DashboardView } from "@/components/views/dashboard-view";
import { requireCurrentOrganization } from "@/lib/current-company";
import { appRouter } from "@/server/routers";

export default async function DashboardPage() {
  await connection();

  const { organization } = await requireCurrentOrganization();
  const caller = appRouter.createCaller({});
  const data = await caller.dashboard.analytics({ organizationId: organization.id });

  return <DashboardView data={data} />;
}
