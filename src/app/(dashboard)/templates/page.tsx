import { TemplatesView } from '@/components/views/templates-view'
import { documentTemplates } from '@/lib/mock-data'

export default function TemplatesPage() {
    return <TemplatesView mode="library" templates={documentTemplates} />
}
