import {
  Aperture,
  CalendarDays,
  SquareKanban,
  BriefcaseBusiness,
  Compass,
  FlaskConical,
  GraduationCap,
  House,
  Layers,
  Library,
  Settings2,
  Sprout,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  path: string
  icon: LucideIcon
  /** Aparece direto na barra inferior do celular. Os demais ficam em "Mais". */
  primary: boolean
  /** Uma linha sobre o que a área faz, usada no menu "Mais" e nas páginas. */
  summary: string
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Início', path: '/', icon: House, primary: true, summary: 'Visão geral do que está em andamento.' },
  {
    id: 'quadro',
    label: 'Quadro',
    path: '/quadro',
    icon: SquareKanban,
    primary: true,
    summary: 'Quadro de Estudos: o que você quer aprender, está estudando, aplicando e revisando.',
  },
  {
    id: 'calendario',
    label: 'Calendário',
    path: '/calendario',
    icon: CalendarDays,
    primary: true,
    summary: 'Quando estudar cada assunto: dia, horário, duração e repetição.',
  },
  {
    id: 'academia',
    label: 'Academia',
    path: '/academia',
    icon: GraduationCap,
    primary: true,
    summary: 'Áreas de interesse, formações e trilhas, disciplinas, atividades e sessões de estudo.',
  },
  {
    id: 'discovery',
    label: 'Discovery',
    path: '/discovery',
    icon: Compass,
    primary: false,
    summary: 'Um tema novo por semana para investigar fora da rotina.',
  },
  {
    id: 'laboratorio',
    label: 'Laboratório',
    path: '/laboratorio',
    icon: FlaskConical,
    primary: false,
    summary: 'Exercícios práticos para fixar, aplicar e criar a partir do que você estuda.',
  },
  {
    id: 'diario',
    label: 'Diário Visual',
    path: '/diario',
    icon: Aperture,
    primary: false,
    summary: 'Fotos, áudios e textos sobre o que você observa no dia a dia.',
  },
  {
    id: 'repertorio',
    label: 'Repertório',
    path: '/repertorio',
    icon: Library,
    primary: false,
    summary: 'Sua biblioteca de referências: livros, artigos, filmes, obras, exemplos e ideias.',
  },
  {
    id: 'portfolio',
    label: 'Portfólio Vivo',
    path: '/portfolio',
    icon: Layers,
    primary: false,
    summary: 'Projetos organizados a partir do que você estudou e criou.',
  },
  {
    id: 'carreira',
    label: 'Carreira',
    path: '/carreira',
    icon: BriefcaseBusiness,
    primary: false,
    summary: 'Perfil profissional, experiências, competências e currículos.',
  },
  {
    id: 'evolucao',
    label: 'Evolução',
    path: '/evolucao',
    icon: Sprout,
    primary: false,
    summary: 'O caminho percorrido: linha do tempo e reflexões.',
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    path: '/configuracoes',
    icon: Settings2,
    primary: false,
    summary: 'Tema, armazenamento, backup e privacidade.',
  },
]

export const PRIMARY_NAV = NAV_ITEMS.filter((item) => item.primary)
export const SECONDARY_NAV = NAV_ITEMS.filter((item) => !item.primary)

export function findNavItem(id: string): NavItem {
  const item = NAV_ITEMS.find((i) => i.id === id)
  if (!item) throw new Error(`Área desconhecida: ${id}`)
  return item
}
