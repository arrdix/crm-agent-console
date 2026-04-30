import { redirect } from 'next/navigation'
import { getPostSignInPath } from '@/lib/current-company'

export default async function HomePage() {
    redirect(await getPostSignInPath())
}
