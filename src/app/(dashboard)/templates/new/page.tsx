import { TemplatesView } from '@/components/views/templates-view'
import { documentTemplates } from '@/lib/mock-data'

export default function NewTemplatePage() {
    return <TemplatesView mode="editor" templates={documentTemplates} templateId="new" />
}
