import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Página não encontrada" description="Este endereço não corresponde a nenhuma área do PRISMA." />
      <Link to="/" className="font-medium text-accent underline-offset-4 hover:underline">
        Voltar ao Início
      </Link>
    </>
  )
}
