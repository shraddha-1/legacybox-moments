import { useEffect, useId, useRef, useState } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'
import { MomentForm } from './MomentForm'
import type { MomentValues } from '../lib/validateMoment'
import { Thumb } from './Thumb'
import { useToast } from './Toast'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { formatShort, formatTime } from '../lib/time'

export type CardState = 'suggested' | 'lowConfidence' | 'confirmed' | 'changed' | 'hidden'

export interface SuggestionCardProps {
  /** Which of the five states to show. The card never guesses; the parent decides. */
  state: CardState
  /** The title to show: the edited one when state is "changed". */
  title: string
  startS: number
  lengthS: number
  tapeLengthS: number
  /** Who kept or edited it, e.g. "Kate". */
  person: string
  /** "family" = the family added it themselves, so there is no AI wording at all. */
  origin?: 'ai' | 'family'
  /** Seed for the placeholder thumbnail. */
  thumbSeed?: string
  /** Heading level, so the card fits under whatever heading is above it. */
  headingLevel?: 1 | 2 | 3 | 4
  /**
   * row: thumbnail, title, all actions (the default, used on the states page).
   * compact: a list item with only Hide; the title opens the moment (needs onSelect).
   * detail: the moment that is open in the player: big title, Keep / Edit / Hide.
   */
  variant?: 'row' | 'compact' | 'detail'
  /** Small line above the title in the detail variant, e.g. "Moment 1 of 3". */
  caption?: string
  /** Compact: opens this moment in the player. */
  onSelect?: () => void
  /** Compact: this moment is the one in the player (shown as "Playing", no actions). */
  selected?: boolean
  /** Called right after Hide, so a page that removes the card can move focus somewhere sensible. */
  onHidden?: () => void
  /** Stable id used to find this card's buttons from outside (data-focus-id). */
  focusKey?: string
  onKeep: () => void
  onHide: () => void
  onShow: () => void
  onEdit: (values: MomentValues) => void
  onUndoEdit: () => void
  className?: string
}

type FocusTarget = 'hide' | 'show' | 'edit'

/**
 * One AI-suggested moment, in one of five states.
 * Rules this component keeps (see README for the full list):
 *  - focus never falls to <body>: after each action it moves to the control that replaces the one you used
 *  - every state has words and an icon, never colour alone
 *  - state changes are announced through the shared live region
 */
export function SuggestionCard(props: SuggestionCardProps) {
  const { state, title, startS, lengthS, tapeLengthS, person, origin = 'ai', thumbSeed, headingLevel = 3, variant = 'row', caption, selected = false, focusKey, className = '' } = props
  const titleId = useId()
  const announce = useAnnouncer()
  const showToast = useToast()
  const [editing, setEditing] = useState(false)

  const hideRef = useRef<HTMLButtonElement>(null)
  const showRef = useRef<HTMLButtonElement>(null)
  const editRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const pending = useRef<FocusTarget | 'name' | null>(null)

  // Runs after every render: if an action asked for focus to move, do it once the
  // new buttons exist. This is what keeps focus off <body> when a button disappears.
  useEffect(() => {
    const target = pending.current
    if (!target) return
    const el = { hide: hideRef, show: showRef, edit: editRef, name: nameRef }[target].current
    if (el) {
      el.focus()
      pending.current = null
    }
  })

  const Heading = `h${headingLevel}` as 'h1' | 'h2' | 'h3' | 'h4'
  const isAi = origin === 'ai' && (state === 'suggested' || state === 'lowConfidence')
  const prefix = state === 'suggested' ? 'Suggested: ' : state === 'lowConfidence' ? 'Possibly: ' : ''

  const keep = () => {
    pending.current = 'edit' // Keep disappears; Edit is the next control in the row
    props.onKeep()
    announce(`${title} kept.`)
  }
  const hide = () => {
    pending.current = 'show'
    props.onHide()
    props.onHidden?.()
    announce(`${title} hidden. Undo available.`)
    showToast({
      message: 'Moment hidden',
      onUndo: () => {
        pending.current = 'hide'
        props.onShow()
        announce(`${title} shown again.`)
      },
    })
  }
  const showAgain = () => {
    pending.current = 'hide'
    props.onShow()
    announce(`${title} shown again.`)
  }
  const undoEdit = () => {
    pending.current = 'edit'
    props.onUndoEdit()
    announce(`Edit undone. Showing the original name.`)
  }
  const save = (values: MomentValues) => {
    // What to go back to if the family taps Undo in the toast.
    const before: MomentValues | null =
      state === 'changed' || origin === 'family' ? { title, startS, lengthS } : null
    pending.current = 'edit'
    setEditing(false)
    props.onEdit(values)
    announce(`${values.title} saved. Undo available.`)
    showToast({
      message: 'Moment edited',
      onUndo: () => {
        pending.current = 'edit'
        if (before) props.onEdit(before)
        else props.onUndoEdit()
        announce('Edit undone.')
      },
    })
  }
  const cancel = () => {
    pending.current = 'edit'
    setEditing(false)
  }
  const startEditing = () => {
    pending.current = 'name'
    setEditing(true)
  }

  // ----- hidden: a quiet one-line row -----
  if (state === 'hidden') {
    return (
      <article
        aria-labelledby={titleId}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-2 motion-safe:animate-fade-in ${className}`}
      >
        <p id={titleId} className="flex min-w-0 items-center gap-2 text-base text-muted">
          <Icon name="visibility_off" size={22} />
          <span>
            Hidden: <span className="font-medium text-ink">{title}</span>
          </span>
        </p>
        <Button ref={showRef} onClick={showAgain} aria-label={`Show again: ${title}`}>
          Show again
        </Button>
      </article>
    )
  }

  // ----- the other four states share one layout -----
  const stateLabel =
    state === 'suggested' ? (
      <Label icon="auto_awesome" iconClass="text-accent" text="Suggested" textClass="text-muted" />
    ) : state === 'lowConfidence' ? (
      <Label icon="auto_awesome" iconClass="text-accent" text="Maybe" textClass="font-semibold text-accent" />
    ) : (
      <Label
        icon="person"
        iconClass="text-muted"
        text={`${origin === 'family' ? 'Added' : state === 'changed' ? 'Edited' : 'Kept'} by ${person}`}
        textClass="text-muted"
      />
    )

  const compact = variant === 'compact'
  const detail = variant === 'detail'

  const buttons = (
    <div className={detail ? 'grid grid-cols-1 gap-3 sm:grid-cols-3' : 'flex flex-col gap-2 sm:flex-row sm:flex-wrap'}>
      {!compact && (state === 'suggested' || state === 'lowConfidence') && (
        <Button onClick={keep} icon="check" aria-label={`Keep ${title}`}>
          Keep
        </Button>
      )}
      {!compact && (
        <Button ref={editRef} onClick={startEditing} icon="edit" aria-label={`Edit ${title}`}>
          Edit
        </Button>
      )}
      {!(compact && selected) && (
        <Button
          ref={hideRef}
          onClick={hide}
          icon="visibility_off"
          aria-label={`Hide ${title}`}
          data-focus-id={focusKey ? `${focusKey}-hide` : undefined}
        >
          Hide
        </Button>
      )}
      {!compact && state === 'changed' && (
        <Button onClick={undoEdit} aria-label={`Undo edit of ${title}`} className={detail ? 'sm:col-span-3' : ''}>
          Undo edit
        </Button>
      )}
    </div>
  )

  const form = (
    <div className="motion-safe:animate-fade-in">
      <MomentForm initial={{ title, startS, lengthS }} tapeLengthS={tapeLengthS} onSave={save} onCancel={cancel} nameRef={nameRef} />
    </div>
  )

  const titleNode = (
    <Heading
      id={titleId}
      className={detail ? 'mt-1 text-3xl leading-tight font-bold tracking-tight sm:text-4xl' : 'text-lg leading-snug font-semibold'}
    >
      {isAi && (
        <>
          <span className="sr-only">{prefix.trim()}</span>{' '}
        </>
      )}
      {compact && props.onSelect && !selected ? (
        <button type="button" onClick={props.onSelect} className="cursor-pointer text-left font-semibold hover:underline">
          {title}
        </button>
      ) : (
        title
      )}
    </Heading>
  )

  const meta = (
    <p className={`mt-1 flex flex-wrap items-center gap-x-2 text-muted ${detail ? 'text-lg' : 'text-base'}`}>
      <span>
        <span className="sr-only">Starts at </span>
        {formatTime(startS)}
      </span>
      <span aria-hidden="true">·</span>
      {stateLabel}
      <span className="sr-only">. Lasts {formatShort(lengthS)}.</span>
    </p>
  )

  if (detail) {
    return (
      <article
        aria-labelledby={titleId}
        tabIndex={-1}
        data-focus-id={focusKey ? `${focusKey}-detail` : undefined}
        className={`outline-none ${className}`}
      >
        {caption && <p className="text-base font-semibold text-muted">{caption}</p>}
        <div key={state} className="motion-safe:animate-fade-in">
          {titleNode}
          {meta}
        </div>
        <div className="mt-5">{editing ? form : buttons}</div>
      </article>
    )
  }

  return (
    <article aria-labelledby={titleId} className={`@container ${className}`}>
      <div className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 @md:grid-cols-[11rem_1fr]">
        <div
          className={`rounded-2xl ${selected ? 'p-0.5 ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''} ${compact && props.onSelect && !selected ? 'cursor-pointer' : ''}`}
          onClick={compact && !selected ? props.onSelect : undefined}
        >
          <Thumb seed={thumbSeed ?? title} seconds={lengthS} badge={selected ? 'Playing' : undefined} />
        </div>
        <div key={state} className="min-w-0 motion-safe:animate-fade-in">
          {titleNode}
          {meta}
        </div>
        <div className={compact ? 'col-span-2 @md:col-span-1 @md:col-start-2' : 'col-span-2'}>
          {editing ? form : buttons}
        </div>
      </div>
    </article>
  )
}

function Label({ icon, iconClass, text, textClass }: { icon: 'auto_awesome' | 'person'; iconClass: string; text: string; textClass: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon name={icon} size={20} className={iconClass} />
      <span className={textClass}>{text}</span>
    </span>
  )
}
