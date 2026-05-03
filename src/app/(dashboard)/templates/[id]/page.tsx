import { TemplatesView } from '@/components/views/templates-view'
import { documentTemplates } from '@/lib/mock-data'

export function generateStaticParams() {
    return documentTemplates.map((template) => ({ id: template.id }))
}

export default async function TemplateEditorPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params

    return <TemplatesView mode="editor" templates={documentTemplates} templateId={id} />
}
