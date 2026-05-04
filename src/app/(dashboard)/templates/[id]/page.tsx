import { notFound } from 'next/navigation'
import { TemplateCreateFlow } from '@/components/views/template-create-flow'
import { requireCurrentOrganization } from '@/lib/current-company'
import { getDocumentTemplateForOrganization } from '@/lib/document-templates'
import { starterDocumentTemplates } from '@/lib/template-starters'

export default async function TemplateEditorPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params
    const { organization } = await requireCurrentOrganization()
    const template = await getDocumentTemplateForOrganization({
        organizationId: organization.id,
        templateId: id,
    })

    if (!template) {
        notFound()
    }

    return (
        <TemplateCreateFlow
            mode="edit"
            organizationId={organization.id}
            starters={starterDocumentTemplates}
            template={template}
        />
    )
}
