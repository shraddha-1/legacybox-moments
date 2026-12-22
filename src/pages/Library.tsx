import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Thumb } from '../components/Thumb'
import { library, type Tape } from '../data/library'
import { formatTime } from '../lib/time'
import { FILTERS, statusLine, originalLabel, tapeFilter, tapeName, type TapeFilter } from '../lib/tapeText'
import { Button } from '../components/Button'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { focusSoon } from '../lib/focus'
import { useDispatch, useStore } from '../state/StoreProvider'
import { resolveMoments } from '../state/useMoments'

function TapeTile({ tape, count, muted }: { tape: Tape; count: number; muted: boolean }) {
  const store = useStore()
  const isPrivate = !!store.privateTapes[String(tape.id)]
  const renamed = store.names[String(tape.id)]
  const name = tapeName(tape, renamed)
  const label = originalLabel(tape, renamed)
  const dispatch = useDispatch()
  const announce = useAnnouncer()
  return (
    <li className="flex flex-col gap-3">
      <Link
        to={`/tape/${tape.id}`}
        data-focus-id={`tape-${tape.id}`}
        className="group flex flex-1 flex-col gap-3 rounded-3xl"
      >
        <Thumb
          seed={`tape-${tape.id}`}
          badge={formatTime(tape.lengthS)}
          className="aspect-[4/3] rounded-3xl transition-opacity group-hover:opacity-90"
        />
        <div className="px-1">
          <h2 className="text-xl font-semibold">{name}</h2>
          {label && <p className="text-base text-muted">Tape label: {label}</p>}
          <p className="mt-1 flex gap-2 text-lg text-muted">
            {tape.working && count === 0 && !muted && <Icon name="schedule" size={24} className="mt-0.5" />}
            {muted && count === 0 && <Icon name="person" size={24} className="mt-0.5" />}
            <span>{statusLine(tape, count, muted)}</span>
          </p>
          {isPrivate && (
            <p className="mt-1 inline-flex items-center gap-1 text-base text-muted">
              <Icon name="lock" size={20} />
              Private
            </p>
          )}
        </div>
      </Link>
      {muted && (
        <Button
          icon="auto_awesome"
          aria-label={`Search ${name} for moments`}
          onClick={() => {
            dispatch({ type: 'setMuted', tape: tape.id, value: false })
            announce(`Searching ${name} for moments.`)
            focusSoon(`tape-${tape.id}`)
          }}
          className="self-start"
        >
          Search for moments
        </Button>
      )}
    </li>
  )
}

export function Library() {
  const store = useStore()
  const announce = useAnnouncer()
  const [filter, setFilter] = useState<TapeFilter>('all')
  const rows = library.tapes.map((tape) => {
    const muted = !!store.muted[String(tape.id)]
    const count = resolveMoments(tape, store).filter((m) => m.state !== 'hidden').length
    return { tape, count, muted, filter: tapeFilter(tape, count, muted) }
  })
  const shown = rows.filter((r) => filter === 'all' || r.filter === filter)
  // Only offer chips that have something in them, so no chip leads to an empty page.
  const chips = FILTERS.filter((f) => f.id === 'all' || rows.some((r) => r.filter === f.id))

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{library.family}’ tapes</h1>
      <p className="mt-2 text-lg text-muted">{library.tapes.length} tapes</p>

      <div role="group" aria-label="Filter tapes" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {chips.map((f) => {
          const pressed = f.id === filter
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => {
                setFilter(f.id)
                const n = rows.filter((r) => f.id === 'all' || r.filter === f.id).length
                announce(`${f.label}: showing ${n} ${n === 1 ? 'tape' : 'tapes'}.`)
              }}
              className={`min-h-11 shrink-0 cursor-pointer rounded-full px-4 text-base whitespace-nowrap ${
                pressed ? 'bg-soft font-semibold text-ink' : 'font-medium text-muted hover:bg-soft'
              }`}
            >
              {f.label}
            </button>
          )
        })}
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 md:grid-cols-3">
        {shown.map(({ tape, count, muted }) => (
          <TapeTile key={tape.id} tape={tape} count={count} muted={muted} />
        ))}
      </ul>
    </div>
  )
}
