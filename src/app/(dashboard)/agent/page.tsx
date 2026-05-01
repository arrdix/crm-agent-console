import { connection } from "next/server";
import { AgentView } from "@/components/views/agent-view";
import { requireCurrentOrganization } from "@/lib/current-company";

export default async function AgentPage() {
  await connection();

  const { organization } = await requireCurrentOrganization();

  return <AgentView organization={organization} />;
}
