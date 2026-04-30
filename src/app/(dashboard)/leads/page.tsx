import { connection } from "next/server";
import { LeadsView } from "@/components/views/leads-view";
import { requireCurrentOrganization } from "@/lib/current-company";
import { appRouter } from "@/server/routers";

export default async function LeadsPage() {
  await connection();

  const { organization } = await requireCurrentOrganization();
  const caller = appRouter.createCaller({});
  const data = await caller.leads.list({ organizationId: organization.id });

  return <LeadsView data={data} />;
}
