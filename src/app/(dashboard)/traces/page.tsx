import { connection } from "next/server";
import { TracesView } from "@/components/views/traces-view";
import { requireCurrentOrganization } from "@/lib/current-company";
import { listPipelineTracesForOrganization } from "@/lib/pipeline-traces";

export default async function TracesPage() {
  await connection();

  const { organization } = await requireCurrentOrganization();
  const runs = await listPipelineTracesForOrganization(organization.id);

  return <TracesView organizationId={organization.id} runs={runs} />;
}
