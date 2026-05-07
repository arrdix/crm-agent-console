import { eq } from "drizzle-orm";
import { IntegrationsView } from "@/components/views/integrations-view";
import { requireDb } from "@/db/require-db";
import { messagingConnections } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";

export default async function IntegrationsPage() {
  const { organization } = await requireCurrentOrganization();
  const connections = await requireDb()
    .select()
    .from(messagingConnections)
    .where(eq(messagingConnections.organizationId, organization.id));
  const telegramConnection = connections.find((connection) => connection.platform === "telegram") ?? null;
  const whatsappConnection = connections.find((connection) => connection.platform === "whatsapp") ?? null;

  return (
    <IntegrationsView
      telegramConnection={telegramConnection}
      whatsappConnection={whatsappConnection}
    />
  );
}
