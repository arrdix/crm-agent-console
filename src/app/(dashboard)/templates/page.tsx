import { TemplatesView } from '@/components/views/templates-view'
import { requireCurrentOrganization } from '@/lib/current-company'
import { listDocumentTemplatesForOrganization } from '@/lib/document-templates'
import { starterDocumentTemplates } from '@/lib/template-starters'

export default async function TemplatesPage() {
    const { organization } = await requireCurrentOrganization()
    const templates = await listDocumentTemplatesForOrganization(organization.id)

    return (
        <TemplatesView
            mode="library"
            starters={starterDocumentTemplates}
            templates={templates}
        />
    )
}
