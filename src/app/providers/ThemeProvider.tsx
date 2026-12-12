import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { settingsRepository } from '@/database/repositories'

export type Theme = 'escuro' | 'claro'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => Promise<void>
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const MIRROR_KEY = 'prisma:tema'

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'claro' ? '#F2F3F8' : '#12151F'
  try {
    localStorage.setItem(MIRROR_KEY, theme)
  } catch {
    // Sem localStorage o tema ainda funciona; só pode piscar ao abrir.
  }
}

function initialTheme(): Theme {
  return document.documentElement.dataset.theme === 'claro' ? 'claro' : 'escuro'
}

/** Tema escuro por padrão; a escolha fica no banco local e é espelhada para abrir sem piscar. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initialTheme)
  // Se a usuária trocar o tema antes de a preferência salva terminar de
  // carregar, a escolha dela vale e o valor antigo é descartado.
  const chosenByUser = useRef(false)

  useEffect(() => {
    let active = true
    settingsRepository
      .get('theme')
      .then((saved) => {
        if (!active || chosenByUser.current) return
        setThemeState(saved)
        applyTheme(saved)
      })
      .catch(() => {
        // Mantém o tema atual se o banco não puder ser lido.
      })
    return () => {
      active = false
    }
  }, [])

  const setTheme = useCallback(async (next: Theme) => {
    chosenByUser.current = true
    setThemeState(next)
    applyTheme(next)
    await settingsRepository.set('theme', next)
  }, [])

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme precisa estar dentro de <ThemeProvider>')
  return ctx
}
