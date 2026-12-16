import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'
import { NAV_ITEMS, PRIMARY_NAV, SECONDARY_NAV, type NavItem } from '@/app/router/navigation'
import { Sheet } from '@/components/ui/Sheet'
import { Wordmark } from '@/components/ui/Spectrum'
import { cx } from '@/utils/cx'
import { ScrollReset } from './ScrollReset'
import { RunningTimerBar } from '@/modules/academia/StudyTimer'

/**
 * Estrutura geral:
 * - celular: conteúdo + barra inferior com 4 áreas e "Mais" (alcance do polegar);
 * - computador (≥ 1024px): menu lateral com todas as áreas.
 * O item ativo é marcado pela faixa espectral, a assinatura visual do PRISMA.
 */
/** Telas que precisam de largura total no computador (Quadro de Estudos e Calendário). */
function isWide(location: { pathname: string }) {
  return location.pathname === '/quadro' || location.pathname === '/calendario'
}

export function AppShell() {
  const [moreOpen, setMoreOpen] = useState(false)
  const location = useLocation()
  const inSecondary = SECONDARY_NAV.some((item) => isActive(item, location.pathname))

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <ScrollReset />
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-full bg-accent px-4 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Ir para o conteúdo
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-4 py-7 lg:flex">
        <NavLink to="/" className="mb-9 px-3" aria-label="PRISMA, ir para o Início">
          <Wordmark />
        </NavLink>
        <nav aria-label="Áreas do PRISMA" className="flex flex-1 flex-col gap-0.5">
          {NAV_ITEMS.map((item, index) => (
            <SideLink key={item.id} item={item} separated={item.id === 'configuracoes' || index === 4} />
          ))}
        </nav>
        <p className="px-3 text-xs text-muted">Observe. Investigue. Crie. Evolua.</p>
      </aside>

      <main id="conteudo" className="min-w-0 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(var(--nav-h)+env(safe-area-inset-bottom)+2rem)] sm:px-8 lg:px-14 lg:pt-12 lg:pb-16">
        <div className={cx('mx-auto lg:mx-0', isWide(location) ? 'max-w-[110rem]' : 'max-w-4xl')}>
          <RunningTimerBar />
          <Outlet />
        </div>
      </main>

      <nav
        aria-label="Áreas principais"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/92 backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid h-[var(--nav-h)] max-w-xl grid-cols-5">
          {PRIMARY_NAV.map((item) => (
            <li key={item.id}>
              <BottomLink item={item} />
            </li>
          ))}
          <li>
            <button
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cx('relative flex h-full w-full flex-col items-center justify-center gap-1 text-xs', inSecondary ? 'text-ink' : 'text-muted')}
            >
              {inSecondary && <ActiveBar />}
              <Ellipsis className="size-[1.375rem]" strokeWidth={1.75} aria-hidden />
              Mais
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Todas as áreas">
        <ul className="-mx-2 flex flex-col">
          {SECONDARY_NAV.map((item) => (
            <li key={item.id}>
              <NavLink
                to={item.path}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  cx('flex items-start gap-4 rounded-md px-2 py-3 transition-colors hover:bg-raised', isActive && 'bg-raised')
                }
              >
                <item.icon className="mt-0.5 size-5 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
                <span>
                  <span className="block font-medium">{item.label}</span>
                  <span className="block text-sm text-muted">{item.summary}</span>
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}

function isActive(item: NavItem, pathname: string) {
  return item.path === '/' ? pathname === '/' : pathname === item.path || pathname.startsWith(`${item.path}/`)
}

function ActiveBar({ vertical }: { vertical?: boolean }) {
  return vertical ? (
    <span aria-hidden className="spectrum-v absolute top-2 bottom-2 left-0 w-0.5 rounded-full" />
  ) : (
    <span aria-hidden className="spectrum absolute top-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full" />
  )
}

function BottomLink({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) =>
        cx('relative flex h-full flex-col items-center justify-center gap-1 text-xs transition-colors', isActive ? 'text-ink' : 'text-muted')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <ActiveBar />}
          <item.icon className="size-[1.375rem]" strokeWidth={isActive ? 2 : 1.75} aria-hidden />
          {item.label}
        </>
      )}
    </NavLink>
  )
}

function SideLink({ item, separated }: { item: NavItem; separated: boolean }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={({ isActive }) =>
        cx(
          'relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.9375rem] transition-colors',
          isActive ? 'bg-raised text-ink' : 'text-muted hover:bg-raised/60 hover:text-ink',
          separated && 'mt-5',
          item.id === 'configuracoes' && 'mt-auto',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <ActiveBar vertical />}
          <item.icon className="size-[1.125rem]" strokeWidth={isActive ? 2 : 1.75} aria-hidden />
          {item.label}
        </>
      )}
    </NavLink>
  )
}
