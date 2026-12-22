import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Tape } from '../data/library'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { focusSoon } from '../lib/focus'
import { originalLabel, tapeName } from '../lib/tapeText'
import { useDispatch, useStore } from '../state/StoreProvider'
import { Button } from './Button'
import { useToast } from './Toast'

/**
 * The tape's title, with Rename. The family's name is stored on top of the tape;
 * the original label never changes (and the year is still read from it).
 */
export function TapeTitle({ tape }: { tape: Tape }) {
  const store = useStore()
  const dispatch = useDispatch()
  const announce = useAnnouncer()
  const showToast = useToast()
  const uid = useId()
  const input = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const renamed = store.names[String(tape.id)]
  const name = tapeName(tape, renamed)
  const label = originalLabel(tape, renamed)
  const errorId = `${uid}-error`

  useEffect(() => {
    if (!editing) return
    input.current?.focus() // select() alone does not move focus in every browser (Safari)
    input.current?.select()
  }, [editing])

  const close = () => {
    setEditing(false)
    setError('')
    focusSoon('rename-tape')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = value.trim()
    if (!next) {
      setError('Give the tape a name, or press Cancel.')
      input.current?.focus()
      return
    }
    const before = renamed
    close()
    if (next === name) return
    dispatch({ type: 'renameTape', tape: tape.id, name: next })
    announce(`Tape renamed to ${next}. Undo available.`)
    showToast({
      message: 'Tape renamed',
      onUndo: () => {
        dispatch({ type: 'renameTape', tape: tape.id, name: before })
        announce('Rename undone.')
        focusSoon('rename-tape')
      },
    })
  }

  if (editing) {
    return (
      <form noValidate onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && close()} className="flex flex-col gap-3">
        {/* keep a heading on the page while the field is open */}
        <h1 className="sr-only">{name}</h1>
        <label htmlFor={`${uid}-name`} className="sr-only">
          Tape name
        </label>
        <input
          id={`${uid}-name`}
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={80}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`min-h-14 w-full rounded-xl bg-white px-4 text-3xl font-bold tracking-tight sm:text-4xl ${error ? 'border-2 border-ink' : 'border border-[#b9b5ad]'}`}
        />
        {error && (
          <p id={errorId} className="text-base font-medium text-ink">
            <span className="font-semibold">Needs a fix: </span>
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="submit" variant="primary" className="w-full sm:w-auto">
            Save
          </Button>
          <Button onClick={close} className="w-full sm:w-auto">
            Cancel
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{name}</h1>
        <Button
          icon="edit"
          data-focus-id="rename-tape"
          aria-label={`Rename ${name}`}
          onClick={() => {
            setValue(name)
            setEditing(true)
          }}
        >
          Rename
        </Button>
      </div>
      {label && <p className="mt-1 text-base text-muted">Tape label: {label}</p>}
    </div>
  )
}
