import { Route, Routes } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs, useTab } from '@/components/ui/Collection'
import { AgendaTab } from './tabs/AgendaTab'
import { DisciplinasTab } from './tabs/DisciplinasTab'
import { EstudoTab } from './tabs/EstudoTab'
import { PlanosTab } from './tabs/PlanosTab'
import { FormacaoTab } from './tabs/FormacaoTab'
import { ProcessosTab } from './tabs/ProcessosTab'
import { SubjectPage } from './SubjectPage'
import { ExamPage } from './ExamPage'

const TABS = [
  { value: 'agenda', label: 'Agenda' },
  { value: 'disciplinas', label: 'Disciplinas' },
  { value: 'estudo', label: 'Estudo' },
  { value: 'planos', label: 'Planos' },
  { value: 'formacao', label: 'Formação' },
  { value: 'processos', label: 'Processos seletivos' },
] as const

type Tab = (typeof TABS)[number]['value']

export function AcademiaPage() {
  return (
    <Routes>
      <Route index element={<AcademiaHome />} />
      <Route path="disciplina/:id" element={<SubjectPage />} />
      <Route path="processo/:id" element={<ExamPage />} />
    </Routes>
  )
}

function AcademiaHome() {
  const [tab, setTab] = useTab<Tab>(
    TABS.map((t) => t.value),
    'agenda',
  )
  return (
    <>
      <PageHeader title="Academia" description="Formação, disciplinas, prazos, sessões de estudo e processos seletivos." />
      <Tabs label="Seções da Academia" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === 'agenda' && <AgendaTab />}
      {tab === 'disciplinas' && <DisciplinasTab />}
      {tab === 'estudo' && <EstudoTab />}
      {tab === 'planos' && <PlanosTab />}
      {tab === 'formacao' && <FormacaoTab />}
      {tab === 'processos' && <ProcessosTab />}
    </>
  )
}
