import { z } from 'zod'

/**
 * Formulários descritos por configuração. Cada módulo declara seus campos e o
 * formulário, a validação e a conversão para o registro saem daqui.
 * Campos opcionais vazios viram `undefined`: nada é preenchido por conta própria.
 */

export type FieldType = 'combo' | 'text' | 'textarea' | 'date' | 'time' | 'number' | 'select' | 'list' | 'tags' | 'url' | 'email' | 'checkbox'

export interface FieldDef {
  name: string
  label: string
  type: FieldType
  required?: boolean
  hint?: string
  placeholder?: string
  options?: readonly { value: string; label: string }[]
  rows?: number
  /** Agrupa campos lado a lado no computador. */
  half?: boolean
  min?: number
  max?: number
  /** Texto da opção vazia em listas não obrigatórias (padrão: "Sem definição"). */
  emptyLabel?: string
  /** Limite de caracteres (campos de texto). */
  maxLength?: number
}

export type FormValues = Record<string, string | string[] | boolean>

const isBlank = (v: string) => v.trim() === ''

export function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodType> = {}
  for (const f of fields) {
    if (f.type === 'checkbox') {
      shape[f.name] = z.boolean()
      continue
    }
    if (f.type === 'tags') {
      shape[f.name] = f.required ? z.array(z.string()).min(1, `Adicione pelo menos uma ${f.label.toLowerCase()}.`) : z.array(z.string())
      continue
    }
    let s = z.string()
    if (f.required) s = s.refine((v) => !isBlank(v), `Preencha ${f.label.toLowerCase()}.`)
    if (f.maxLength) s = s.refine((v) => v.trim().length <= f.maxLength!, `Use até ${f.maxLength} caracteres.`)
    if (f.type === 'time') s = s.refine((v) => isBlank(v) || /^([01]\d|2[0-3]):[0-5]\d$/.test(v.trim()), 'Use o formato HH:MM, por exemplo 19:30.')
    if (f.type === 'email') s = s.refine((v) => isBlank(v) || z.email().safeParse(v.trim()).success, 'Confira o e-mail.')
    if (f.type === 'url')
      s = s.refine((v) => isBlank(v) || /^https?:\/\/\S+\.\S+/i.test(v.trim()), 'Use um endereço completo, começando com https://')
    if (f.type === 'number')
      s = s.refine((v) => {
        if (isBlank(v)) return true
        const n = Number(v.replace(',', '.'))
        return Number.isFinite(n) && (f.min === undefined || n >= f.min) && (f.max === undefined || n <= f.max)
      }, f.min !== undefined ? `Use um número a partir de ${f.min}.` : 'Use um número.')
    shape[f.name] = s
  }
  return z.object(shape)
}

/** Valores iniciais do formulário a partir de um registro existente (ou vazio). */
export function toFormValues(fields: FieldDef[], source?: object): FormValues {
  const record = source as Record<string, unknown> | undefined
  const values: FormValues = {}
  for (const f of fields) {
    const v = record?.[f.name]
    if (f.type === 'checkbox') values[f.name] = Boolean(v)
    else if (f.type === 'tags') values[f.name] = Array.isArray(v) ? (v as string[]) : []
    else if (f.type === 'list') values[f.name] = Array.isArray(v) ? (v as string[]).join('\n') : ''
    else if (f.type === 'select') values[f.name] = typeof v === 'string' ? v : (f.required ? (f.options?.[0]?.value ?? '') : '')
    else values[f.name] = v === undefined || v === null ? '' : String(v)
  }
  return values
}

/** Converte os valores do formulário em campos do registro. */
export function fromFormValues(fields: FieldDef[], values: FormValues): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) {
    const v = values[f.name]
    if (f.type === 'checkbox') out[f.name] = Boolean(v)
    else if (f.type === 'tags') out[f.name] = normalizeTags(v as string[])
    else if (f.type === 'list') {
      const items = String(v ?? '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
      out[f.name] = items.length ? items : undefined
    } else if (f.type === 'number') {
      const s = String(v ?? '').trim()
      out[f.name] = s === '' ? undefined : Number(s.replace(',', '.'))
    } else {
      const s = String(v ?? '').trim()
      out[f.name] = s === '' ? undefined : s
    }
  }
  return out
}

export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of tags) {
    const t = raw.trim().toLowerCase().replace(/^#/, '')
    if (t && !seen.has(t)) {
      seen.add(t)
      out.push(t)
    }
  }
  return out
}

/** Remove campos vazios (undefined), para não apagar valores padrão ao mesclar. */
export function definedOnly<T extends Record<string, unknown>>(data: T): Partial<T> {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as Partial<T>
}
