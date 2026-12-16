import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Moon, Sun } from 'lucide-react'
import { db, type ContentTableName } from '@/database/db'
import { settingsRepository } from '@/database/repositories'
import { useTheme, type Theme } from '@/app/providers/ThemeProvider'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/feedback/ToastProvider'
import {
  formatBytes,
  getPersistenceState,
  getStorageInfo,
  requestPersistence,
  type PersistenceState,
  type StorageInfo,
} from '@/services/storage'
import { formatDateTime } from '@/utils/dates'
import { useOnline } from '@/hooks/useOnline'
import { cx } from '@/utils/cx'
import { BackupSection } from './BackupSection'

const AREA_TABLES: { label: string; tables: ContentTableName[] }[] = [
  { label: 'Academia', tables: ['institutions', 'courses', 'subjects', 'academicTasks', 'studyPlans', 'studySessions', 'exams'] },
  { label: 'Discovery (anotações)', tables: ['discoveryNotes'] },
  { label: 'Laboratório', tables: ['exerciseAttempts'] },
  { label: 'Diário Visual', tables: ['visualEntries'] },
  { label: 'Repertório', tables: ['references', 'collections'] },
  { label: 'Portfólio', tables: ['portfolioProjects'] },
  { label: 'Carreira', tables: ['careerProfile', 'experiences', 'skills', 'certifications', 'languages', 'resumes'] },
  { label: 'Evolução', tables: ['goals', 'reflections'] },
  { label: 'Mídias (fotos, áudios, anexos)', tables: ['mediaAssets'] },
]

export function ConfiguracoesPage() {
  return (
    <>
      <PageHeader title="Configurações" description="Tudo o que você registra no PRISMA fica guardado neste aparelho." />
      <div className="divide-y divide-line">
        <AppearanceSection />
        <PreferencesSection />
        <StorageSection />
        <RecordsSection />
        <BackupSection />
        <PrivacySection />
        <AboutSection />
      </div>
    </>
  )
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const options: { value: Theme; label: string; icon: typeof Moon }[] = [
    { value: 'escuro', label: 'Escuro', icon: Moon },
    { value: 'claro', label: 'Claro', icon: Sun },
  ]

  const choose = async (value: Theme) => {
    try {
      await setTheme(value)
    } catch {
      toast.show({ tone: 'erro', message: 'O tema mudou, mas não foi salvo. Ele pode voltar ao padrão quando você reabrir o app.' })
    }
  }

  return (
    <Section title="Aparência" id="aparencia">
      <div role="radiogroup" aria-label="Tema" className="inline-flex rounded-full border border-line bg-surface p-1">
        {options.map((option) => {
          const selected = theme === option.value
          return (
            <button
              key={option.value}
              role="radio"
              aria-checked={selected}
              onClick={() => void choose(option.value)}
              className={cx(
                'inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors',
                selected ? 'bg-raised text-ink' : 'text-muted hover:text-ink',
              )}
            >
              <option.icon className="size-4" aria-hidden />
              {option.label}
            </button>
          )
        })}
      </div>
    </Section>
  )
}

function PreferencesSection() {
  const toast = useToast()
  const dismissed = useLiveQuery(async () => {
    await db.settings.count()
    return settingsRepository.get('dismissedSuggestions')
  }, [])
  return (
    <Section title="Preferências" id="preferencias">
      <div className="max-w-prose">
        <p className="font-medium">Sugestões de projeto dispensadas</p>
        <p className="mt-1 text-sm text-muted">
          {dismissed?.length ? `${dismissed.length} sugestões do Portfólio estão ocultas.` : 'Nenhuma sugestão dispensada.'}
        </p>
        {dismissed && dismissed.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => void settingsRepository.set('dismissedSuggestions', []).then(() => toast.show({ message: 'As sugestões voltaram a aparecer no Portfólio.' }))}
          >
            Mostrar de novo
          </Button>
        )}
        <p className="mt-5 font-medium">Nome na saudação</p>
        <p className="mt-1 text-sm text-muted">O Início usa o primeiro nome do seu perfil na Carreira.</p>
      </div>
    </Section>
  )
}

function StorageSection() {
  const [info, setInfo] = useState<StorageInfo | null | undefined>(undefined)
  const [persistence, setPersistence] = useState<PersistenceState | undefined>(undefined)
  const toast = useToast()

  const refresh = async () => {
    setInfo(await getStorageInfo())
    setPersistence(await getPersistenceState())
  }

  useEffect(() => {
    void refresh()
  }, [])

  const ask = async () => {
    const result = await requestPersistence()
    setPersistence(result)
    toast.show(
      result === 'persistente'
        ? { tone: 'sucesso', message: 'Armazenamento persistente ativado.' }
        : {
            tone: 'info',
            message: 'O navegador não concedeu agora. No Android, instalar o PRISMA na tela inicial costuma liberar esse recurso.',
            duration: 7000,
          },
    )
  }

  return (
    <Section title="Armazenamento" id="armazenamento">
      {info === undefined ? (
        <p className="text-muted">Calculando…</p>
      ) : info === null ? (
        <p className="text-muted">Este navegador não informa o espaço disponível.</p>
      ) : (
        <div className="max-w-md">
          <div className="flex items-baseline justify-between text-sm">
            <span>{formatBytes(info.usage)} usados</span>
            <span className="text-muted">{formatBytes(info.free)} livres</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(info.ratio * 100)} aria-label="Espaço usado">
            <div className={cx('h-full rounded-full', info.low ? 'bg-danger' : 'bg-accent')} style={{ width: `${Math.max(info.ratio * 100, 1)}%` }} />
          </div>
          {info.low && <p className="mt-2 text-sm text-danger">O espaço está ficando baixo. Faça um backup e remova mídias que não usa.</p>}
        </div>
      )}

      <div className="mt-6 max-w-prose">
        <p className="font-medium">
          {persistence === 'persistente' && 'Armazenamento persistente ativo'}
          {persistence === 'nao-persistente' && 'Armazenamento persistente não ativado'}
          {persistence === 'indisponivel' && 'Armazenamento persistente indisponível neste navegador'}
          {persistence === undefined && 'Verificando armazenamento persistente…'}
        </p>
        <p className="mt-1 text-sm text-muted">
          {persistence === 'persistente'
            ? 'O navegador não vai apagar seus registros para liberar espaço. Eles só saem se você excluir.'
            : 'Sem esse recurso, o sistema pode limpar dados de sites quando o aparelho fica sem espaço. Mantenha backups em dia.'}
        </p>
        {persistence === 'nao-persistente' && (
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void ask()}>
            Pedir armazenamento persistente
          </Button>
        )}
      </div>
    </Section>
  )
}

function RecordsSection() {
  const counts = useLiveQuery(async () => {
    const rows = await Promise.all(
      AREA_TABLES.map(async (area) => {
        const values = await Promise.all(area.tables.map((t) => db.table(t).count()))
        return { label: area.label, count: values.reduce((a, b) => a + b, 0) }
      }),
    )
    // Quadro de Estudos: só o que é da usuária (assuntos no quadro ou próprios), não o catálogo.
    const studyTopics = await db.studyTopics.filter((t) => Boolean(t.stage) || t.origin === 'propria').count()
    rows.splice(1, 0, { label: 'Quadro de Estudos', count: studyTopics })
    rows.splice(1, 0, { label: 'Áreas de interesse', count: await db.areas.count() })
    return rows
  }, [])

  const total = counts?.reduce((sum, row) => sum + row.count, 0) ?? 0

  return (
    <Section title="Seus registros" id="registros" aside={counts && <span className="text-sm text-muted">{total} no total</span>}>
      {!counts ? (
        <p className="text-muted">Contando…</p>
      ) : (
        <dl className="grid max-w-md grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-[0.9375rem]">
          {counts.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted">{row.label}</dt>
              <dd className="text-right tabular-nums">{row.count}</dd>
            </div>
          ))}
        </dl>
      )}
    </Section>
  )
}

function PrivacySection() {
  return (
    <Section title="Privacidade" id="privacidade">
      <ul className="flex max-w-prose list-disc flex-col gap-2 pl-5 text-muted marker:text-line">
        <li>Não há conta, login nem servidor do PRISMA. Seus textos, fotos e áudios ficam no banco local deste navegador.</li>
        <li>Nada é sincronizado ou enviado pela internet. O site que hospeda o app só entrega os arquivos do programa.</li>
        <li>Câmera e microfone só são usados quando você pede, e o navegador pede sua permissão antes.</li>
        <li>Localização não é usada.</li>
        <li>Para levar os dados a outro aparelho, use o backup em arquivo. O arquivo é gerado e lido no próprio aparelho.</li>
      </ul>
    </Section>
  )
}

function AboutSection() {
  const online = useOnline()
  const meta = useLiveQuery(() => db.databaseMetadata.get('banco'), [])
  const installed = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches

  return (
    <Section title="Sobre o PRISMA" id="sobre">
      <dl className="grid max-w-md grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-[0.9375rem]">
        <dt className="text-muted">Versão do app</dt>
        <dd className="text-right tabular-nums">{__APP_VERSION__}</dd>
        <dt className="text-muted">Versão do banco</dt>
        <dd className="text-right tabular-nums">{meta?.schemaVersion ?? '—'}</dd>
        <dt className="text-muted">Banco criado em</dt>
        <dd className="text-right">{meta ? formatDateTime(meta.createdAt) : '—'}</dd>
        <dt className="text-muted">Instalado como app</dt>
        <dd className="text-right">{installed ? 'Sim' : 'Não'}</dd>
        <dt className="text-muted">Conexão</dt>
        <dd className="text-right">{online ? 'Online' : 'Offline (tudo continua funcionando)'}</dd>
      </dl>
      <p className="mt-5 text-sm text-muted">Observe. Investigue. Crie. Evolua.</p>
    </Section>
  )
}
