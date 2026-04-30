import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { VaultView } from "@/components/views/vault-view";
import { requireDb } from "@/db/require-db";
import { organizations } from "@/db/schema";
import { requireCurrentOrganization } from "@/lib/current-company";
import { listKnowledgeSources } from "@/lib/knowledge-vault";

export default async function VaultPage() {
  await connection();

  const { organization: currentOrganization } = await requireCurrentOrganization();
  const organizationId = currentOrganization.id;
  const db = requireDb();
  const [sources, organizationRows] = await Promise.all([
    listKnowledgeSources(organizationId),
    db.select().from(organizations).where(eq(organizations.id, organizationId)).limit(1),
  ]);
  const organization = organizationRows[0];

  if (!organization) {
    return (
      <div className="h-full overflow-auto px-7 py-6">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 text-xs text-[var(--text-muted)]">
          Organization not found.
        </div>
      </div>
    );
  }

  return <VaultView organization={organization} sources={sources} />;
}
