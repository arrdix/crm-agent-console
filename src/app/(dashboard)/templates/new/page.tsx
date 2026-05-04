import { TemplateCreateFlow } from '@/components/views/template-create-flow'
import { requireCurrentOrganization } from '@/lib/current-company'
import { starterDocumentTemplates } from '@/lib/template-starters'

export default async function NewTemplatePage() {
    const { organization } = await requireCurrentOrganization()

    return <TemplateCreateFlow mode="create" organizationId={organization.id} starters={starterDocumentTemplates} />
}
