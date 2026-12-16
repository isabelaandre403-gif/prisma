import { Route, Routes } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { MapaTab } from './mapa/MapaTab'
import { StudyTopicPage } from './mapa/StudyTopicPage'

/** Quadro de Estudos: as seis etapas do que você estuda, e a página de cada assunto. */
export function QuadroPage() {
  return (
    <Routes>
      <Route index element={<QuadroHome />} />
      <Route path=":id" element={<StudyTopicPage />} />
    </Routes>
  )
}

function QuadroHome() {
  return (
    <>
      <PageHeader
        title="Quadro de Estudos"
        description="Cada assunto passa por seis etapas: quero aprender, na fila, estudando agora, preciso praticar, já aprendi e preciso revisar. Mova os cartões conforme avança."
      />
      <MapaTab />
    </>
  )
}
