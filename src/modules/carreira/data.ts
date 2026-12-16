import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { FieldDef } from '@/components/form/fields'
import type { Experience, Id, PortfolioProject, Skill } from '@/types/entities'

export const SKILL_CATEGORIES = ['Técnicas da área', 'Ferramentas', 'Pesquisa', 'Comunicação', 'Gestão', 'Estratégia', 'Planejamento', 'Criatividade', 'Design', 'Marketing', 'Outras']
export const LANGUAGE_LEVELS = ['Básico', 'Intermediário', 'Avançado', 'Fluente', 'Nativo']
export const BOND_TYPES = ['Estágio', 'CLT', 'PJ', 'Freelance', 'Voluntário', 'Iniciação científica', 'Monitoria', 'Projeto acadêmico', 'Empresa júnior', 'Outro']

export const profileFields: FieldDef[] = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  { name: 'email', label: 'E-mail', type: 'email', half: true },
  { name: 'phone', label: 'Telefone', type: 'text', half: true },
  { name: 'city', label: 'Cidade', type: 'text', half: true },
  { name: 'links', label: 'Links (portfólio, LinkedIn…)', type: 'list' },
  { name: 'summary', label: 'Resumo profissional', type: 'textarea', rows: 4, hint: 'Escreva com suas palavras. O currículo usa este texto como ponto de partida.' },
  { name: 'goals', label: 'Objetivos profissionais', type: 'textarea', rows: 3 },
  { name: 'interests', label: 'Áreas de interesse', type: 'tags' },
]

export const experienceFields: FieldDef[] = [
  { name: 'organization', label: 'Empresa ou instituição', type: 'text', required: true },
  { name: 'role', label: 'Cargo ou função', type: 'text', required: true },
  { name: 'bond', label: 'Tipo de vínculo', type: 'select', options: BOND_TYPES.map((b) => ({ value: b, label: b })) },
  { name: 'startDate', label: 'Início', type: 'date', half: true },
  { name: 'endDate', label: 'Fim', type: 'date', half: true },
  { name: 'current', label: 'Trabalho aqui atualmente', type: 'checkbox' },
  { name: 'activities', label: 'Atividades realizadas', type: 'list' },
  { name: 'responsibilities', label: 'Responsabilidades', type: 'list' },
  { name: 'provenResults', label: 'Resultados comprováveis', type: 'list', hint: 'Só o que você consegue comprovar. Deixe em branco se não houver.' },
  { name: 'skillNames', label: 'Competências utilizadas', type: 'tags', placeholder: 'Digite e toque em Enter' },
]

export const skillFields: FieldDef[] = [
  { name: 'name', label: 'Competência', type: 'text', required: true },
  { name: 'category', label: 'Categoria', type: 'select', required: true, options: SKILL_CATEGORIES.map((c) => ({ value: c, label: c })) },
]

export const languageFields: FieldDef[] = [
  { name: 'name', label: 'Idioma', type: 'text', required: true, half: true },
  { name: 'level', label: 'Nível', type: 'select', required: true, half: true, options: LANGUAGE_LEVELS.map((l) => ({ value: l, label: l })) },
]

export const certificationFields: FieldDef[] = [
  { name: 'name', label: 'Nome do curso ou certificação', type: 'text', required: true },
  {
    name: 'kind',
    label: 'Tipo',
    type: 'select',
    required: true,
    half: true,
    options: [
      { value: 'curso', label: 'Curso' },
      { value: 'certificacao', label: 'Certificação' },
    ],
  },
  { name: 'date', label: 'Data de conclusão', type: 'date', half: true },
  { name: 'issuer', label: 'Instituição', type: 'text' },
  { name: 'url', label: 'Link do certificado', type: 'url' },
]

/** Converte nomes digitados em competências cadastradas (cria as que faltam). */
export async function skillIdsFromNames(names: string[]): Promise<Id[]> {
  const all = await db.skills.toArray()
  const ids: Id[] = []
  for (const raw of names) {
    const name = raw.trim()
    if (!name) continue
    const found = all.find((s) => s.name.toLowerCase() === name.toLowerCase())
    if (found) ids.push(found.id)
    else {
      const created = await repositories.skills.create({ name: name.charAt(0).toUpperCase() + name.slice(1), category: 'Outras' })
      all.push(created)
      ids.push(created.id)
    }
  }
  return ids
}

/* -------------------------------------------------- Sugestão de relevância */

export const RESUME_OBJECTIVES: { value: string; keywords: string[] }[] = [
  { value: 'Marketing', keywords: ['marketing', 'mídia', 'digital', 'conteúdo', 'campanha', 'redes', 'dados', 'métrica', 'social', 'cliente'] },
  { value: 'Planejamento estratégico', keywords: ['planejamento', 'estratégia', 'estratégico', 'pesquisa', 'insight', 'diagnóstico', 'análise', 'consumidor', 'mercado'] },
  { value: 'Branding', keywords: ['marca', 'branding', 'identidade', 'posicionamento', 'design', 'naming', 'tom de voz', 'arquétipo'] },
  { value: 'Publicidade e propaganda', keywords: ['publicidade', 'propaganda', 'campanha', 'anúncio', 'criação', 'redação', 'agência', 'roteiro', 'peça'] },
  { value: 'Projetos criativos', keywords: ['criação', 'criativo', 'ideia', 'conceito', 'projeto', 'arte', 'fotografia', 'narrativa', 'roteiro'] },
  { value: 'Direção de arte', keywords: ['arte', 'design', 'visual', 'fotografia', 'layout', 'tipografia', 'identidade', 'ilustração', 'cor'] },
  { value: 'Estágio', keywords: [] },
  { value: 'Assistente', keywords: ['organização', 'atendimento', 'suporte', 'gestão', 'comunicação', 'planilha', 'agenda', 'relatório'] },
]

function scoreText(text: string, keywords: string[]): number {
  const t = text.toLowerCase()
  return keywords.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0)
}

export interface RelevanceInput {
  experiences: Experience[]
  skills: Skill[]
  projects: PortfolioProject[]
}

/**
 * Sugere o que tem mais a ver com o objetivo, por palavras-chave. É só uma
 * sugestão de seleção: o texto do currículo continua sendo o que a usuária
 * cadastrou, e ela revisa tudo antes de exportar.
 */
export function suggestForObjective(objective: string, input: RelevanceInput) {
  const keywords = RESUME_OBJECTIVES.find((o) => o.value === objective)?.keywords ?? objective.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
  const skillName = new Map(input.skills.map((s) => [s.id, `${s.name} ${s.category}`]))
  const exp = input.experiences.map((e) => ({
    id: e.id,
    score: scoreText([e.role, e.organization, e.bond, ...(e.activities ?? []), ...(e.responsibilities ?? []), ...(e.skillIds ?? []).map((id) => skillName.get(id) ?? '')].join(' '), keywords),
  }))
  const skills = input.skills.map((s) => ({ id: s.id, score: scoreText(`${s.name} ${s.category}`, keywords) }))
  const projects = input.projects.map((p) => ({ id: p.id, score: scoreText(`${p.name} ${p.category ?? ''} ${p.projectType ?? ''}`, keywords) + (p.featured ? 1 : 0) }))
  const pick = (list: { id: Id; score: number }[], all: boolean) => (keywords.length === 0 || all ? list.map((x) => x.id) : list.filter((x) => x.score > 0).map((x) => x.id))
  return {
    // Experiências: todas entram por padrão (omitir experiências é decisão da usuária), ordenadas por relevância.
    experienceIds: [...exp].sort((a, b) => b.score - a.score).map((x) => x.id),
    skillIds: (() => {
      const relevant = pick(skills, false)
      return relevant.length ? relevant : skills.map((s) => s.id)
    })(),
    projectIds: (() => {
      const relevant = pick(projects, false)
      return relevant.length ? relevant : input.projects.filter((p) => p.featured).map((p) => p.id)
    })(),
  }
}
