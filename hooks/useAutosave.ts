import { useCallback, useEffect, useRef, useState } from 'react'

export type AutosaveState = 'salvo' | 'alterado' | 'salvando' | 'erro'

/**
 * Salva automaticamente textos longos enquanto a usuária escreve:
 * espera uma pausa curta, e também salva ao sair da tela ou esconder o app.
 */
export function useAutosave<T>(value: T, save: (value: T) => Promise<void>, delay = 1200) {
  const [state, setState] = useState<AutosaveState>('salvo')
  const latest = useRef(value)
  const saved = useRef(JSON.stringify(value))
  const saveRef = useRef(save)
  saveRef.current = save

  const flush = useCallback(async () => {
    const serialized = JSON.stringify(latest.current)
    if (serialized === saved.current) return
    setState('salvando')
    try {
      await saveRef.current(latest.current)
      saved.current = serialized
      setState(JSON.stringify(latest.current) === serialized ? 'salvo' : 'alterado')
    } catch {
      setState('erro')
    }
  }, [])

  useEffect(() => {
    latest.current = value
    if (JSON.stringify(value) === saved.current) return
    setState('alterado')
    const t = setTimeout(() => void flush(), delay)
    return () => clearTimeout(t)
  }, [value, delay, flush])

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && void flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      void flush()
    }
  }, [flush])

  return { state, flush }
}

export const AUTOSAVE_LABEL: Record<AutosaveState, string> = {
  salvo: 'Salvo automaticamente',
  alterado: 'Alterações não salvas…',
  salvando: 'Salvando…',
  erro: 'Não foi possível salvar. Tente de novo.',
}
