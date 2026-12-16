import { db } from '@/database/db'
import { guard } from '@/database/errors'
import { repositories } from '@/database/repositories'
import { deleteWithDependents } from '@/services/entities'
import type { AcademicTask, AcademicTaskKind, Course, CourseKind, CourseStatus, Exam, Id, StudyPlanScope, Subject } from '@/types/entities'
import { createStudyTopic } from '@/services/studyMap'
import type { FieldDef } from '@/components/form/fields'
import { nowIso } from '@/utils/ids'

/* ------------------------------------------------------------------ Rótulos */

export const TASK_KINDS: { value: AcademicTaskKind; label: string }[] = [
  { value: 'tarefa', label: 'Tarefa' },
  { value: 'prova', label: 'Prova' },
  { value: 'trabalho', label: 'Trabalho' },
  { value: 'leitura', label: 'Leitura' },
  { value: 'material', label: 'Material de estudo' },
]
export const taskKindLabel = (k: AcademicTaskKind) => TASK_KINDS.find((t) => t.value === k)?.label ?? k

export const COURSE_STATUS: { value: CourseStatus; label: string }[] = [
  { value: 'cursando', label: 'Cursando' },
  { value: 'pretendido', label: 'Pretendido' },
  { value: 'trancado', label: 'Trancado' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'interrompido', label: 'Interrompido' },
]
export const courseStatusLabel = (s: CourseStatus) => COURSE_STATUS.find((c) => c.value === s)?.label ?? s

export const PLAN_SCOPES: { value: StudyPlanScope; label: string }[] = [
  { value: 'semanal', label: 'Plano semanal' },
  { value: 'mensal', label: 'Plano mensal' },
  { value: 'objetivo', label: 'Objetivo de aprendizagem' },
]

/* ---------------------------------------------------------------- Formulários */

export const areaFields: FieldDef[] = [
  { name: 'name', label: 'Nome da área', type: 'text', required: true, placeholder: 'Física, Marketing, Engenharia Aeroespacial…' },
  { name: 'goal', label: 'Objetivo nesta área', type: 'textarea', rows: 2, hint: 'O que você quer alcançar. Opcional.' },
  {
    name: 'level',
    label: 'Nível de conhecimento',
    type: 'select',
    options: [
      { value: 'iniciante', label: 'Iniciante' },
      { value: 'intermediario', label: 'Intermediário' },
      { value: 'avancado', label: 'Avançado' },
    ],
  },
  { name: 'description', label: 'Descrição', type: 'textarea', rows: 2 },
]

export const COURSE_KINDS: { value: CourseKind; label: string }[] = [
  { value: 'formal', label: 'Formação acadêmica (curso numa instituição)' },
  { value: 'independente', label: 'Trilha independente (criada por você)' },
]
export const courseKindLabel = (k?: CourseKind) => (k === 'independente' ? 'Trilha independente' : 'Formação acadêmica')

export const courseFields: FieldDef[] = [
  { name: 'kind', label: 'Tipo', type: 'select', required: true, options: COURSE_KINDS },
  { name: 'name', label: 'Nome', type: 'text', required: true, placeholder: 'Engenharia Aeroespacial, Física por conta própria…' },
  { name: 'areaId', label: 'Área de interesse', type: 'select', options: [], emptyLabel: 'Nenhuma' },
  { name: 'institutionName', label: 'Instituição', type: 'text', hint: 'Para formações acadêmicas. Em trilhas independentes pode ficar vazio.' },
  { name: 'modality', label: 'Modalidade', type: 'select', half: true, options: ['Presencial', 'EAD', 'Híbrido', 'Semipresencial'].map((v) => ({ value: v, label: v })) },
  { name: 'status', label: 'Situação', type: 'select', required: true, half: true, options: COURSE_STATUS },
  { name: 'period', label: 'Período atual', type: 'text', half: true, placeholder: '3º semestre' },
  { name: 'startDate', label: 'Início', type: 'date', half: true },
  { name: 'expectedEndDate', label: 'Previsão de conclusão', type: 'date', half: true },
  { name: 'notes', label: 'Observações', type: 'textarea', rows: 3 },
]

export const subjectFields: FieldDef[] = [
  { name: 'name', label: 'Disciplina ou matéria', type: 'text', required: true },
  { name: 'areaId', label: 'Área de interesse', type: 'select', options: [], emptyLabel: 'Nenhuma' },
  { name: 'courseId', label: 'Formação ou trilha', type: 'select', options: [], emptyLabel: 'Nenhuma' },
  { name: 'notes', label: 'Anotações', type: 'textarea', rows: 3 },
  { name: 'archived', label: 'Arquivar (disciplina encerrada)', type: 'checkbox' },
]

export const taskFields: FieldDef[] = [
  { name: 'title', label: 'O que fazer', type: 'text', required: true },
  { name: 'kind', label: 'Tipo', type: 'select', required: true, half: true, options: TASK_KINDS },
  { name: 'dueDate', label: 'Prazo', type: 'date', half: true },
  { name: 'subjectId', label: 'Disciplina', type: 'select', options: [] },
  { name: 'studyTopicId', label: 'Assunto do Quadro de Estudos', type: 'select', options: [], emptyLabel: 'Nenhum' },
  { name: 'url', label: 'Link', type: 'url', hint: 'Para materiais e leituras on-line. Abrir o link exige internet.' },
  { name: 'notes', label: 'Detalhes', type: 'textarea', rows: 3 },
]

export const sessionFields: FieldDef[] = [
  { name: 'subjectId', label: 'Disciplina', type: 'select', options: [] },
  { name: 'studyTopicId', label: 'Assunto do Quadro de Estudos', type: 'select', options: [], emptyLabel: 'Nenhum' },
  { name: 'date', label: 'Dia', type: 'date', required: true, half: true },
  { name: 'minutes', label: 'Minutos', type: 'number', required: true, half: true, min: 1, max: 1440 },
  { name: 'notes', label: 'O que estudou', type: 'textarea', rows: 3 },
]

export const planFields: FieldDef[] = [
  { name: 'title', label: 'Título', type: 'text', required: true, placeholder: 'Semana de revisão' },
  { name: 'scope', label: 'Tipo', type: 'select', required: true, options: PLAN_SCOPES },
  { name: 'periodStart', label: 'De', type: 'date', half: true },
  { name: 'periodEnd', label: 'Até', type: 'date', half: true },
  { name: 'priorities', label: 'Conteúdos prioritários', type: 'list' },
  { name: 'availableSlots', label: 'Horários disponíveis', type: 'list', hint: 'Um por linha, por exemplo: segunda 19h–21h.' },
  { name: 'notes', label: 'Anotações', type: 'textarea', rows: 3 },
]

export const examFields: FieldDef[] = [
  { name: 'institution', label: 'Instituição ou processo', type: 'text', required: true, placeholder: 'ENEM, Fuvest, Unicamp…' },
  { name: 'intendedCourse', label: 'Curso pretendido', type: 'text', half: true },
  { name: 'examDate', label: 'Data da prova', type: 'date', half: true },
  { name: 'requiredContents', label: 'Conteúdos exigidos', type: 'list' },
  { name: 'preparationPlan', label: 'Plano de preparação', type: 'textarea', rows: 4 },
  { name: 'result', label: 'Resultado', type: 'text', hint: 'Preencha quando sair.' },
  { name: 'notes', label: 'Observações', type: 'textarea', rows: 3 },
]

export const mockFields: FieldDef[] = [
  { name: 'label', label: 'Simulado', type: 'text', required: true, placeholder: 'Simulado 1 — Linguagens' },
  { name: 'date', label: 'Dia', type: 'date', required: true, half: true },
  { name: 'score', label: 'Resultado', type: 'text', half: true, placeholder: '38/45' },
]

/* ---------------------------------------------------------------- Operações */

/** Campo de criação de disciplina: os assuntos (conteúdos) viram assuntos do Mapa, fora do quadro. */
export const subjectTopicsField: FieldDef = {
  name: 'topics',
  label: 'Assuntos da disciplina',
  type: 'list',
  hint: 'Um por linha. Cada um vira um assunto no Quadro de Estudos, fora do quadro, com progresso próprio.',
}

/** Cria a disciplina e, se informados, os assuntos dela. */
export async function createSubject(data: Record<string, unknown>) {
  const { topics, ...rest } = data as { topics?: string[] } & Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>
  const subject = await repositories.subjects.create(rest)
  const area = subject.areaId ? await db.areas.get(subject.areaId) : undefined
  for (const title of (topics ?? []).map((t) => t.trim()).filter(Boolean)) {
    await createStudyTopic({ title, area: area?.name ?? '', subjectId: subject.id })
  }
  return subject
}

/** Salva a formação ou trilha. Cria a instituição se ainda não existir (pelo nome); trilhas podem não ter instituição. */
export async function saveCourse(data: Record<string, unknown>, id?: Id) {
  const { institutionName = '', ...rest } = data as { institutionName?: string } & Partial<Course>
  const name = institutionName.trim()
  let institutionId: Id | undefined
  if (name) {
    const institutions = await db.institutions.toArray()
    let institution = institutions.find((i) => i.name.toLowerCase() === name.toLowerCase())
    if (!institution) institution = await repositories.institutions.create({ name })
    institutionId = institution.id
  }
  const payload = { ...rest, institutionId } as Omit<Course, 'id' | 'createdAt' | 'updatedAt'>
  if (id) await repositories.courses.update(id, payload)
  else await repositories.courses.create(payload)
}

export async function deleteCourse(id: Id) {
  // Disciplinas da formação continuam existindo, só ficam sem formação.
  await guard('salvar', () => db.subjects.where('courseId').equals(id).modify({ courseId: undefined, updatedAt: nowIso() }))
  await repositories.courses.remove(id)
}

export async function deleteSubject(id: Id) {
  await deleteWithDependents('subject', 'subjects', id, async () => {
    await db.academicTasks.where('subjectId').equals(id).modify({ subjectId: undefined })
    await db.studySessions.where('subjectId').equals(id).modify({ subjectId: undefined })
    // Os assuntos da disciplina continuam no Mapa, só sem o vínculo.
    await db.studyTopics.where('subjectId').equals(id).modify((t) => void delete t.subjectId)
    const subject = await db.subjects.get(id)
    await db.studyEvents.where('subjectId').equals(id).modify((e) => {
      if (!e.title && !e.studyTopicId && subject) e.title = subject.name
      delete e.subjectId
    })
  })
}

export async function toggleTask(task: AcademicTask) {
  const done = !task.done
  await repositories.academicTasks.update(task.id, { done, doneAt: done ? nowIso() : undefined })
}

export async function addMock(exam: Exam, mock: { date: string; label: string; score?: string }) {
  const mocks = [...(exam.mockResults ?? []), mock].sort((a, b) => a.date.localeCompare(b.date))
  await repositories.exams.update(exam.id, { mockResults: mocks })
}

export async function removeMock(exam: Exam, index: number) {
  await repositories.exams.update(exam.id, { mockResults: (exam.mockResults ?? []).filter((_, i) => i !== index) })
}

/** Ordena tarefas: com prazo primeiro (mais próximo antes), depois sem prazo. */
export function sortTasks(tasks: AcademicTask[]): AcademicTask[] {
  return [...tasks].sort((a, b) => {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    return b.createdAt.localeCompare(a.createdAt)
  })
}

export function withOptions(fields: FieldDef[], name: string, options: { value: string; label: string }[]): FieldDef[] {
  return fields.map((f) => (f.name === name ? { ...f, options } : f))
}

/* ------------------------------------------------------ Cronômetro de estudo */

// O cronômetro agora vive em `src/services/studyTimer.ts`. Mantido aqui por compatibilidade.
export { readTimer, writeTimer, type RunningTimer } from '@/services/studyTimer'
