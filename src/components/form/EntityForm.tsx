import { useEffect, useId, useLayoutEffect, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, Input, Select, TextArea } from '@/components/ui/Field'
import { TagInput } from '@/components/ui/TagInput'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/feedback/ToastProvider'
import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { DatabaseError } from '@/database/errors'
import { cx } from '@/utils/cx'
import { buildSchema, fromFormValues, toFormValues, type FieldDef, type FormValues } from './fields'

interface EntityFormSheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  fields: FieldDef[]
  record?: object
  submitLabel?: string
  successMessage?: string
  /** Recebe os campos já convertidos. Deve lançar erro se não salvar. */
  onSubmit: (data: Record<string, unknown>) => Promise<void>
  extra?: ReactNode
  /** Botão extra à esquerda (por exemplo, excluir). */
  secondaryAction?: ReactNode
}

/** Formulário em painel: valida, mostra erros por campo e confirma o salvamento. */
export function EntityFormSheet({
  open,
  onClose,
  title,
  description,
  fields,
  record,
  submitLabel = 'Salvar',
  successMessage = 'Salvo.',
  onSubmit,
  extra,
  secondaryAction,
}: EntityFormSheetProps) {
  const formId = useId()
  const toast = useToast()
  const confirm = useConfirm()
  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(buildSchema(fields)) as never,
    defaultValues: toFormValues(fields, record),
  })

  // Recarrega os valores só ao abrir (ou ao trocar de registro), nunca
  // enquanto a usuária digita, mesmo que a tela de trás se atualize.
  // useLayoutEffect: a recarga acontece antes de a tela aparecer, para não
  // apagar o que for digitado logo no primeiro instante.
  const recordId = (record as { id?: string } | undefined)?.id
  useLayoutEffect(() => {
    if (open) reset(toFormValues(fields, record))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, recordId])

  // Opções de listas que chegam depois de abrir (lidas do banco): reaplica o
  // valor já escolhido, senão a lista apareceria vazia mesmo com um valor salvo.
  const optionsKey = fields
    .filter((f) => f.type === 'select')
    .map((f) => `${f.name}:${f.options?.length ?? 0}`)
    .join('|')
  useEffect(() => {
    if (!open) return
    for (const f of fields) if (f.type === 'select') setValue(f.name, getValues(f.name), { shouldDirty: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optionsKey, open])

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(fromFormValues(fields, values))
      toast.show({ message: successMessage })
      onClose()
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível salvar. Tente de novo.' })
    }
  })

  const close = async () => {
    if (
      isDirty &&
      !(await confirm({ title: 'Descartar alterações?', message: 'O que você escreveu neste formulário não foi salvo.', confirmLabel: 'Descartar', cancelLabel: 'Continuar editando', destructive: true }))
    )
      return
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={() => void close()}
      title={title}
      description={description}
      footer={
        <>
          {secondaryAction && <div className="sm:mr-auto">{secondaryAction}</div>}
          <Button variant="secondary" onClick={() => void close()}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const error = errors[f.name]?.message as string | undefined
          const wrap = cx(!f.half && 'sm:col-span-2')
          if (f.type === 'checkbox') {
            return (
              <label key={f.name} className={cx('flex min-h-11 items-center gap-3', wrap)}>
                <input type="checkbox" className="size-5 accent-[var(--accent)]" {...register(f.name)} />
                <span>{f.label}</span>
              </label>
            )
          }
          return (
            <div key={f.name} className={wrap}>
              <Field label={f.label} hint={f.type === 'list' ? (f.hint ?? 'Um item por linha.') : f.hint} error={error} optional={!f.required}>
                {(props) => {
                  if (f.type === 'textarea' || f.type === 'list')
                    return <TextArea {...props} rows={f.rows ?? (f.type === 'list' ? 3 : 4)} placeholder={f.placeholder} {...register(f.name)} />
                  if (f.type === 'select')
                    return (
                      <Select {...props} {...register(f.name)}>
                        {!f.required && <option value="">{f.emptyLabel ?? 'Sem definição'}</option>}
                        {f.options?.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </Select>
                    )
                  if (f.type === 'tags')
                    return (
                      <Controller
                        control={control}
                        name={f.name}
                        render={({ field }) => (
                          <TagInput {...props} value={field.value as string[]} onChange={field.onChange} placeholder={f.placeholder} />
                        )}
                      />
                    )
                  if (f.type === 'combo')
                    return (
                      <>
                        <Input {...props} list={`${props.id}-opcoes`} autoComplete="off" placeholder={f.placeholder} {...register(f.name)} />
                        <datalist id={`${props.id}-opcoes`}>
                          {f.options?.map((o) => (
                            <option key={o.value} value={o.value} />
                          ))}
                        </datalist>
                      </>
                    )
                  const inputType = { date: 'date', time: 'time', number: 'text', url: 'url', email: 'email', text: 'text' }[f.type as 'text']
                  return (
                    <Input
                      {...props}
                      type={inputType}
                      maxLength={f.maxLength}
                      inputMode={f.type === 'number' ? 'decimal' : undefined}
                      placeholder={f.placeholder}
                      {...register(f.name)}
                    />
                  )
                }}
              </Field>
            </div>
          )
        })}
        {extra && <div className="sm:col-span-2">{extra}</div>}
      </form>
    </Sheet>
  )
}
