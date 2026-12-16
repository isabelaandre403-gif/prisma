import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, useTab } from '@/components/ui/Collection'
import { AgendaTab } from './tabs/AgendaTab'
import { DisciplinasTab } from './tabs/DisciplinasTab'
import { EstudoTab } from './tabs/EstudoTab'
import { PlanosTab } from './tabs/PlanosTab'
import { AreasTab } from './tabs/AreasTab'
import { AreaPage } from './AreaPage'
import { ProcessosTab } from './tabs/ProcessosTab'
import { SubjectPage } from './SubjectPage'
import { ExamPage } from './ExamPage'

const TABS = [
  { value: 'formacao', label: 'Áreas e trilhas' },
  { value: 'disciplinas', label: 'Disciplinas' },
  { value: 'agenda', label: 'Atividades' },
  { value: 'estudo', label: 'Sessões' },
  { value: 'planos', label: 'Planos' },
  { value: 'processos', label: 'Processos seletivos' },
] as const

type Tab = (typeof TABS)[number]['value']

export function AcademiaPage() {
  return (
    <Routes>
      <Route index element={<AcademiaHome />} />
      <Route path="disciplina/:id" element={<SubjectPage />} />
      <Route path="processo/:id" element={<ExamPage />} />
      {/* Endereços antigos do Quadro de Estudos (antes ficava dentro da Academia). */}
      <Route path="mapa/:id" element={<OldTopicRedirect />} />
      <Route path="area/:id" element={<AreaPage />} />
    </Routes>
  )
}

function OldTopicRedirect() {
  const { id } = useParams()
  return <Navigate to={`/quadro/${id ?? ''}`} replace />
}

function AcademiaHome() {
  const location = useLocation()
  const hasPlans = useLiveQuery(async () => (await db.studyPlans.count()) > 0, [], false)
  const [tab, setTab] = useTab<Tab>(
    TABS.map((t) => t.value),
    'formacao',
  )
  const params = new URLSearchParams(location.search)
  if (params.get('aba') === 'mapa') {
    params.delete('aba')
    const rest = params.toString()
    return <Navigate to={`/quadro${rest ? `?${rest}` : ''}`} replace />
  }
  // Planos só aparecem para quem já tem algum (ou chegou pelo link do Calendário).
  const tabs = TABS.filter((t) => t.value !== 'planos' || hasPlans || tab === 'planos')
  return (
    <>
      <PageHeader
        title="Academia"
        description="Como seus estudos se organizam: áreas de interesse, formações e trilhas, disciplinas, atividades com prazo e o histórico de sessões."
      />
      <Tabs label="Seções da Academia" tabs={[...tabs]} value={tab} onChange={setTab} />
      {tab === 'formacao' && <AreasTab />}
      {tab === 'disciplinas' && <DisciplinasTab />}
      {tab === 'agenda' && <AgendaTab />}
      {tab === 'estudo' && <EstudoTab />}
      {tab === 'planos' && <PlanosTab />}
      {tab === 'processos' && <ProcessosTab />}
    </>
  )
}
