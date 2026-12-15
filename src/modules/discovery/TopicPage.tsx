import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Aperture, BookmarkPlus, Check, Map as MapIcon, Pencil, Play, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { DiscoveryNote, DiscoveryTopic } from '@/types/entities'
import { BackLink, Badge, BulletList, FavoriteButton } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { TextArea } from '@/components/ui/Field'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { RelatedPanel } from '@/components/media/Links'
import { useToast } from '@/components/feedback/ToastProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { deleteWithDependents } from '@/services/entities'
import { setTopicStatus, STATUS_LABEL, topicStatus } from '@/services/discovery'
import { addDiscoveryTopicToMap } from '@/services/studyMap'
import { formatDateTime } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { topicFields } from './fields'

export function TopicPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const remove = useDeleteAction()
  const [editing, setEditing] = useState(false)

  const data = useLiveQuery(async () => {
    const topic = await db.discoveryTopics.get(id)
    if (!topic) return { topic: null }
    const [sessions, notes] = await Promise.all([db.discoverySessions.where('topicId').equals(id).toArray(), db.discoveryNotes.where('topicId').equals(id).toArray()])
    const mapLinks = await db.relations
      .filter((r) => (r.fromType === 'studyTopic' && r.toType === 'discoveryTopic' && r.toId === id) || (r.toType === 'studyTopic' && r.fromType === 'discoveryTopic' && r.fromId === id))
      .toArray()
    const mapIds = mapLinks.map((r) => (r.fromType === 'studyTopic' ? r.fromId : r.toId))
    const inMap = (await db.studyTopics.bulkGet(mapIds)).find(Boolean)
    return { topic, status: topicStatus(sessions, id), notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), inMap }
  }, [id])

  useEffect(() => {
    if (data?.topic) document.title = `${data.topic.title} · PRISMA`
  }, [data?.topic])

  if (!data) return null
  if (!data.topic) return <NotFoundPage />
  const { topic, status, notes = [], inMap } = data

  const addToMap = async () => {
    try {
      const { id: mapId, created } = await addDiscoveryTopicToMap(topic)
      toast.show({
        message: created ? 'Tema adicionado ao Mapa de Estudos, em Quero aprender.' : 'Este tema já está no Mapa de Estudos.',
        action: { label: 'Abrir', onClick: () => navigate(`/academia/mapa/${mapId}`) },
      })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível adicionar ao Mapa de Estudos.' })
    }
  }

  const changeStatus = async (next: 'investigando' | 'salvo' | 'concluido', message: string) => {
    try {
      await setTopicStatus(topic.id, next)
      toast.show({ message })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível atualizar o tema.' })
    }
  }

  return (
    <article>
      <BackLink to="/discovery" label="Discovery" />
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {topic.category}
            {topic.origin === 'propria' && <Badge>Tema próprio</Badge>}
            {status && status !== 'sugerido' && <Badge tone={status === 'concluido' ? 'ok' : 'luz'}>{STATUS_LABEL[status]}</Badge>}
          </p>
          <h1 className="mt-2 font-display text-2xl font-normal tracking-[-0.01em] lg:text-3xl">{topic.title}</h1>
        </div>
        <FavoriteButton
          active={Boolean(topic.favorite)}
          label={topic.favorite ? 'Remover dos favoritos' : 'Favoritar'}
          onToggle={() => void repositories.discoveryTopics.update(topic.id, { favorite: !topic.favorite })}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {status !== 'investigando' && status !== 'concluido' && (
          <Button icon={<Play />} onClick={() => void changeStatus('investigando', 'Investigação iniciada.')}>
            Iniciar investigação
          </Button>
        )}
        {status === 'investigando' && (
          <Button icon={<Check />} onClick={() => void changeStatus('concluido', 'Tema concluído.')}>
            Marcar como concluído
          </Button>
        )}
        {status === 'concluido' && (
          <Button variant="secondary" icon={<Play />} onClick={() => void changeStatus('investigando', 'Investigação reaberta.')}>
            Investigar de novo
          </Button>
        )}
        {status !== 'salvo' && status !== 'concluido' && (
          <Button variant="secondary" icon={<BookmarkPlus />} onClick={() => void changeStatus('salvo', 'Tema salvo para depois.')}>
            Salvar para depois
          </Button>
        )}
        {inMap ? (
          <Button variant="secondary" icon={<MapIcon />} onClick={() => navigate(`/academia/mapa/${inMap.id}`)}>
            Ver no Mapa de Estudos
          </Button>
        ) : (
          <Button variant="secondary" icon={<MapIcon />} onClick={() => void addToMap()}>
            Adicionar ao Mapa de Estudos
          </Button>
        )}
      </div>

      {topic.context && <p className="prose-serif mt-8">{topic.context}</p>}

      {topic.question && (
        <blockquote className="relative my-8 py-1 pl-6">
          <span aria-hidden className="spectrum-v absolute inset-y-0 left-0 w-0.5 rounded-full" />
          <p className="font-display text-xl leading-snug italic lg:text-2xl">{topic.question}</p>
        </blockquote>
      )}

      <div className="flex max-w-[68ch] flex-col">
        <TopicSection title="Por que esse assunto é interessante">{topic.whyInteresting && <p>{topic.whyInteresting}</p>}</TopicSection>
        <TopicSection title="O que investigar">{topic.whatToInvestigate.length > 0 && <BulletList items={topic.whatToInvestigate} />}</TopicSection>
        <TopicSection title="Relações com outras áreas">
          {topic.connections.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {topic.connections.map((c) => (
                <li key={c} className="rounded-full border border-line px-3 py-1 text-sm">
                  {c}
                </li>
              ))}
            </ul>
          )}
        </TopicSection>
        <TopicSection title="Possíveis aplicações em publicidade, comunicação ou criação">{topic.applications.length > 0 && <BulletList items={topic.applications} />}</TopicSection>
        <TopicSection title="Sugestões de observação">
          {topic.observationIdeas.length > 0 && <BulletList items={topic.observationIdeas} />}
          <Button variant="secondary" size="sm" icon={<Aperture />} className="mt-4" onClick={() => navigate(`/diario?novo=1&tema=${topic.id}`)}>
            Registrar observação no Diário Visual
          </Button>
        </TopicSection>
      </div>

      <Notes topic={topic} notes={notes} />

      <RelatedPanel type="discoveryTopic" id={topic.id} allow={['studyTopic', 'reference', 'portfolioProject', 'creativeExercise', 'visualEntry']} />

      {topic.origin === 'propria' && (
        <div className="mt-6 flex gap-2 border-t border-line pt-5">
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar tema
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 />}
            className="text-danger"
            onClick={async () => {
              const ok = await remove({
                title: 'Excluir tema próprio?',
                message: 'O tema, suas anotações e relações serão excluídos.',
                run: () =>
                  deleteWithDependents('discoveryTopic', 'discoveryTopics', topic.id, async () => {
                    await db.discoveryNotes.where('topicId').equals(topic.id).delete()
                    await db.discoverySessions.where('topicId').equals(topic.id).delete()
                  }),
              })
              if (ok) navigate('/discovery')
            }}
          >
            Excluir
          </Button>
        </div>
      )}
      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar tema"
        fields={topicFields}
        record={topic}
        onSubmit={async (d) => {
          await repositories.discoveryTopics.update(topic.id, {
            whatToInvestigate: [],
            connections: [],
            applications: [],
            observationIdeas: [],
            context: '',
            question: '',
            whyInteresting: '',
            ...(definedOnly(d) as Partial<DiscoveryTopic>),
          })
        }}
      />
    </article>
  )
}

function TopicSection({ title, children }: { title: string; children: ReactNode }) {
  if (!children || (Array.isArray(children) && children.every((c) => !c))) return null
  return (
    <section className="border-t border-line py-5">
      <h2 className="mb-2 text-sm font-semibold text-muted">{title}</h2>
      {children}
    </section>
  )
}

function Notes({ topic, notes }: { topic: DiscoveryTopic; notes: DiscoveryNote[] }) {
  const [kind, setKind] = useState<'anotacao' | 'descoberta'>('anotacao')
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const remove = useDeleteAction()

  const add = async () => {
    if (!text.trim()) return
    setSaving(true)
    try {
      await repositories.discoveryNotes.create({ topicId: topic.id, kind, text: text.trim() })
      setText('')
      toast.show({ message: kind === 'descoberta' ? 'Descoberta registrada.' : 'Anotação salva.' })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível salvar.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-4 border-t border-line py-5" aria-labelledby="notas">
      <h2 id="notas" className="text-lg font-semibold">
        Anotações e descobertas
      </h2>
      <div className="mt-3 rounded-lg bg-surface p-4">
        <div role="radiogroup" aria-label="Tipo de registro" className="mb-3 flex gap-1">
          {(['anotacao', 'descoberta'] as const).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cx('h-9 rounded-full px-3.5 text-sm', kind === k ? 'bg-raised font-medium text-ink' : 'text-muted hover:text-ink')}
            >
              {k === 'anotacao' ? 'Anotação' : 'Descoberta'}
            </button>
          ))}
        </div>
        <TextArea
          aria-label={kind === 'anotacao' ? 'Nova anotação' : 'Nova descoberta'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={kind === 'anotacao' ? 'Ideias, perguntas, trechos lidos…' : 'O que você descobriu investigando este tema?'}
        />
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={() => void add()} disabled={!text.trim()} loading={saving}>
            Salvar
          </Button>
        </div>
      </div>
      {notes.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {notes.map((n) => (
            <li key={n.id} className="group flex gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="mb-1 flex items-center gap-2 text-xs text-muted">
                  {n.kind === 'descoberta' ? <Badge tone="luz">Descoberta</Badge> : <Badge>Anotação</Badge>}
                  {formatDateTime(n.createdAt)}
                </p>
                <p className="whitespace-pre-line">{n.text}</p>
              </div>
              <button
                aria-label="Excluir registro"
                className="self-start rounded-full p-2 text-muted hover:text-danger"
                onClick={() => void remove({ title: 'Excluir registro?', message: 'Esta anotação será excluída.', run: () => repositories.discoveryNotes.remove(n.id) })}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
