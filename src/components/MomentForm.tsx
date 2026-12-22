import { useId, useRef, useState, type FormEvent, type Ref } from 'react'
import { Button } from './Button'
import { formatTime } from '../lib/time'
import { validateMoment, type Field, type MomentValues } from '../lib/validateMoment'

interface Props {
  initial?: MomentValues
  tapeLengthS: number
  submitLabel?: string
  onSave: (values: MomentValues) => void
  onCancel: () => void
  nameRef?: Ref<HTMLInputElement>
}

/** Inline edit form (lives inside the card, not a modal). */
export function MomentForm({ initial, tapeLengthS, submitLabel = 'Save', onSave, onCancel, nameRef }: Props) {
  const uid = useId()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [start, setStart] = useState(initial ? formatTime(initial.startS) : '')
  const [end, setEnd] = useState(initial ? formatTime(initial.startS + initial.lengthS) : '')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const refs = { title: useRef<HTMLInputElement>(null), start: useRef<HTMLInputElement>(null), end: useRef<HTMLInputElement>(null) }

  function submit(e: FormEvent) {
    e.preventDefault()
    const result = validateMoment({ title, start, end }, tapeLengthS)
    setErrors(result.errors)
    if (result.values) return onSave(result.values)
    const first = (['title', 'start', 'end'] as const).find((f) => result.errors[f])
    if (first) refs[first].current?.focus()
  }

  const field = (f: Field, label: string, value: string, set: (v: string) => void, hint?: string) => {
    const id = `${uid}-${f}`
    const describedBy = [hint ? `${id}-hint` : '', errors[f] ? `${id}-error` : ''].filter(Boolean).join(' ')
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        <input
          id={id}
          ref={(el) => {
            refs[f].current = el
            if (f === 'title' && nameRef) {
              if (typeof nameRef === 'function') nameRef(el)
              else nameRef.current = el
            }
          }}
          value={value}
          onChange={(e) => set(e.target.value)}
          aria-invalid={errors[f] ? true : undefined}
          aria-describedby={describedBy || undefined}
          inputMode={f === 'title' ? undefined : 'numeric'}
          autoComplete="off"
          className={`min-h-11 w-full rounded-xl border bg-white px-3 text-base ${errors[f] ? 'border-ink border-2' : 'border-[#b9b5ad]'}`}
        />
        {hint && (
          <p id={`${id}-hint`} className="text-base text-muted">
            {hint}
          </p>
        )}
        {errors[f] && (
          <p id={`${id}-error`} className="text-base font-medium text-ink">
            <span className="font-semibold">Needs a fix: </span>
            {errors[f]}
          </p>
        )}
      </div>
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
      className="flex flex-col gap-4"
    >
      {field('title', 'Name', title, setTitle)}
      <div className="flex flex-col gap-4 sm:flex-row">
        {field('start', 'Starts at', start, setStart, 'Like 0:04:12')}
        {field('end', 'Ends at', end, setEnd, 'Like 0:04:50')}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          {submitLabel}
        </Button>
        <Button onClick={onCancel} className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  )
}
