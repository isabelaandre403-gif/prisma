/** Utilidades de data no fuso e idioma do aparelho (pt-BR). */

export function greetingFor(date: Date): string {
  const h = date.getHours()
  if (h >= 5 && h < 12) return 'Bom dia'
  if (h >= 12 && h < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/** Dia no formato AAAA-MM-DD, no fuso local (não em UTC). */
export function toIsoDay(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Segunda-feira da semana da data, como AAAA-MM-DD. */
export function startOfWeekIso(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (d.getDay() + 6) % 7 // segunda = 0
  d.setDate(d.getDate() - offset)
  return toIsoDay(d)
}

/** Semana ISO 8601, como "2026-W50". Usada para escolher o Tema da Semana. */
export function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h} h`
  return `${h} h ${m} min`
}

/** "hoje", "amanhã", "ontem" ou "12 de dez." para um dia AAAA-MM-DD. */
export function formatDay(isoDay: string, today: Date = new Date()): string {
  const diff = daysBetween(toIsoDay(today), isoDay)
  if (diff === 0) return 'hoje'
  if (diff === 1) return 'amanhã'
  if (diff === -1) return 'ontem'
  const [y, m, d] = isoDay.split('-').map(Number)
  const date = new Date(y!, m! - 1, d!)
  const sameYear = y === today.getFullYear()
  return new Intl.DateTimeFormat('pt-BR', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

/** Diferença em dias entre dois dias AAAA-MM-DD (b − a). */
export function daysBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number)
  const [yb, mb, db] = b.split('-').map(Number)
  return Math.round((Date.UTC(yb!, mb! - 1, db!) - Date.UTC(ya!, ma! - 1, da!)) / 86_400_000)
}

export function addDays(isoDay: string, days: number): string {
  const [y, m, d] = isoDay.split('-').map(Number)
  return toIsoDay(new Date(y!, m! - 1, d! + days))
}

export function startOfMonthIso(date: Date): string {
  return toIsoDay(new Date(date.getFullYear(), date.getMonth(), 1))
}
