import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BackLink } from '../components/BackLink'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { MomentCard } from '../components/MomentCard'
import { MomentForm } from '../components/MomentForm'
import { Player } from '../components/Player'
import { getTape, library, type Tape } from '../data/library'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { focusSoon } from '../lib/focus'
import { formatLong } from '../lib/time'
import { tapeName } from '../lib/tapeText'
import { TapeTitle } from '../components/TapeTitle'
import { useDispatch, useStore } from '../state/StoreProvider'
import { useMoments, visibleMoments } from '../state/useMoments'

export function TapePage() {
  const { id } = useParams()
  const tape = getTape(Number(id))
  if (!tape) {
    return (
      <div className="mx-auto max-w-3xl">
        <BackLink to="/">All tapes</BackLink>
        <h1 className="mt-6 text-3xl font-bold">We couldn’t find that tape</h1>
        <p className="mt-2 text-lg text-muted">
          Try going back to <Link to="/" className="font-semibold text-accent underline underline-offset-4">all tapes</Link>.
        </p>
      </div>
    )
  }
  // Keyed so every tape starts with fresh local UI state (forms closed, nothing playing).
  return <TapeView key={tape.id} tape={tape} />
}

function TapeView({ tape }: { tape: Tape }) {
  const store = useStore()
  const dispatch = useDispatch()
  const announce = useAnnouncer()
  const moments = useMoments(tape)
  const shown = visibleMoments(moments)
  const key = String(tape.id)
  const isPrivate = !!store.privateTapes[key]
  const muted = !!store.muted[key]
  const description = store.descriptions[key]
  const name = tapeName(tape, store.names[key])

  const [playingId, setPlayingId] = useState<string | null>(null)
  const [showHidden, setShowHidden] = useState(false)
  const [adding, setAdding] = useState(false)
  const [describing, setDescribing] = useState(false)
  const [asked, setAsked] = useState<string[]>([])
  const addButton = useRef<HTMLButtonElement>(null)
  const addName = useRef<HTMLInputElement>(null)
  const describeButton = useRef<HTMLButtonElement>(null)
  const describeField = useRef<HTMLTextAreaElement>(null)

  // The moment open in the player. If it gets hidden it is no longer in `shown`, so we are back to the whole tape.
  const playing = shown.find((m) => m.id === playingId) ?? null
  const playingNumber = playing ? shown.indexOf(playing) : 0
  const hiddenCount = moments.length - shown.length
  const expanded = showHidden && hiddenCount > 0
  const listed = expanded ? moments : shown

  const open = (id: string) => {
    setPlayingId(id)
    focusSoon(`${id}-detail`) // the thing you pressed may have just changed, so land on the moment itself
  }
  const next = () => {
    const to = shown[(playingNumber + 1) % shown.length]
    setPlayingId(to.id)
    announce(`Moment ${shown.indexOf(to) + 1} of ${shown.length}: ${to.title}.`)
  }
  /** The playing moment was hidden: move on to its neighbour, or back to the tape. */
  const playingHidden = () => {
    const i = shown.findIndex((m) => m.id === playingId)
    const to = shown[i + 1] ?? shown[i - 1]
    setPlayingId(to?.id ?? null)
    focusSoon(to ? `${to.id}-detail` : 'hidden-toggle')
  }

  useEffect(() => {
    if (adding) addName.current?.focus()
  }, [adding])
  useEffect(() => {
    if (describing) describeField.current?.focus()
  }, [describing])

  const hasAiMoments = tape.moments.length > 0 && !muted
  const nothingFound = !tape.working && tape.moments.length === 0 && !tape.notSure
  const showNotice = !tape.working && !hasAiMoments && shown.length === 0 && !muted
  const intro = tape.summary ?? null

  return (
    <div className="mx-auto max-w-[1200px]">
        {playing ? (
        <button
          type="button"
          onClick={() => {
            setPlayingId(null)
            focusSoon('play-highlights')
          }}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-lg font-semibold text-accent underline underline-offset-4"
        >
          <Icon name="arrow_back" size={24} />
          {name}
        </button>
      ) : (
        <BackLink to="/">All tapes</BackLink>
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        {/* ---------- left: player and facts ---------- */}
        <section aria-label="Tape" className="min-w-0">
          <Player
            key={playing ? playing.id : `tape-${tape.id}`}
            seed={playing ? playing.id : `tape-${tape.id}`}
            title={playing ? undefined : name}
            lengthS={playing ? playing.lengthS : tape.lengthS}
            ticks={playing ? [] : shown.map((m) => m.startS)}
          />

          {playing ? (
            <div className="mt-5">
              <MomentCard
                key={playing.id}
                tape={tape}
                moment={playing}
                variant="detail"
                headingLevel={1}
                caption={`Moment ${playingNumber + 1} of ${shown.length}`}
                onHidden={playingHidden}
              />
              <button
                type="button"
                onClick={() => {
                  setPlayingId(null)
                  focusSoon('play-highlights')
                }}
                className="mt-4 min-h-11 cursor-pointer px-1 text-lg font-semibold text-accent underline underline-offset-4"
              >
                Watch it in the full tape
              </button>
            </div>
          ) : (
            <div className="mt-5">
              <TapeTitle tape={tape} />
              <p className="mt-2 text-lg text-muted">
                {[tape.year?.text, formatLong(tape.lengthS), isPrivate && 'Only you can see this tape'].filter(Boolean).join(' · ')}
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {shown.length > 0 && (
                  <Button
                    variant="primary"
                    icon="play_arrow"
                    data-focus-id="play-highlights"
                    onClick={() => open(shown[0].id)}
                    className="w-full sm:w-auto"
                  >
                    Play highlights
                  </Button>
                )}
                <Button
                  icon={isPrivate ? 'lock_open' : 'lock'}
                  onClick={() => {
                    dispatch({ type: 'setPrivate', tape: tape.id, value: !isPrivate })
                    announce(isPrivate ? 'This tape is shared with the family again.' : 'This tape is now private. Only you can see it.')
                  }}
                  className="w-full sm:w-auto"
                >
                  {isPrivate ? 'Share with family' : 'Make private'}
                </Button>
              </div>
              {/* summary: only when the AI was sure, or the family wrote their own */}
              {description ? (
                <div className="mt-6 max-w-prose">
                  <p className="text-lg leading-relaxed">{description}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-base text-muted">
                    <Icon name="person" size={20} />
                    Written by {library.person}
                  </p>
                </div>
              ) : (
                intro && (
                  <div className="mt-6 max-w-prose">
                    <p className="text-lg leading-relaxed">{intro}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-base text-muted">
                      <Icon name="auto_awesome" size={20} className="text-accent" />
                      Suggested summary
                    </p>
                  </div>
                )
              )}

              {showNotice && (
                <div className="mt-6 max-w-[34rem] rounded-2xl border border-line bg-white p-5 sm:p-6">
                  <p className="text-xl leading-snug">
                    {nothingFound
                      ? 'We didn’t find anything to suggest on this tape.'
                      : 'We weren’t sure what’s on this tape, so we didn’t suggest anything.'}
                  </p>
                  <p className="mt-3 text-base text-muted">
                    You know it better than we do. Tell us, or ask someone who was there.
                  </p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button
                      ref={describeButton}
                      variant="primary"
                      onClick={() => setDescribing(true)}
                      aria-expanded={describing}
                      className="w-full sm:w-auto"
                    >
                      Describe it
                    </Button>
                    {library.invited.map((p) => {
                      const first = p.name.split(' ')[0]
                      const done = asked.includes(first)
                      return (
                        <Button
                          key={p.name}
                          aria-label={`${done ? 'Asked' : 'Ask'} ${first} about ${name}`}
                          aria-disabled={done || undefined}
                          icon={done ? 'check' : undefined}
                          onClick={() => {
                            if (done) return
                            setAsked([...asked, first])
                            announce(`We’ll let ${first} know you’d like their help with this tape.`)
                          }}
                          className="w-full sm:w-auto"
                        >
                          {done ? `Asked ${first}` : `Ask ${first}`}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              )}

              {describing && (
                <form
                  className="mt-6 flex max-w-prose flex-col gap-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const text = describeField.current?.value.trim() ?? ''
                    if (!text) return describeField.current?.focus()
                    dispatch({ type: 'describe', tape: tape.id, text })
                    setDescribing(false)
                    announce('Description saved.')
                    describeButton.current?.focus()
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDescribing(false)
                      describeButton.current?.focus()
                    }
                  }}
                >
                  <label htmlFor="describe" className="text-base font-semibold">
                    What’s on this tape?
                  </label>
                  <textarea
                    id="describe"
                    ref={describeField}
                    defaultValue={description}
                    rows={4}
                    className="w-full rounded-xl border border-[#b9b5ad] bg-white p-3 text-base"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button type="submit" variant="primary" className="w-full sm:w-auto">Save</Button>
                    <Button
                      onClick={() => {
                        setDescribing(false)
                        describeButton.current?.focus()
                      }}
                      className="w-full sm:w-auto"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>

        {/* ---------- right: moments ---------- */}
        <section aria-labelledby="moments-heading" className="min-w-0">
          <h2 id="moments-heading" className="text-2xl font-semibold">
            Moments
          </h2>

          {tape.working && moments.length === 0 && (
            <Notice>
              <p className="text-lg font-semibold">We’re still looking at this tape.</p>
              <p className="mt-1 text-base text-muted">Moments will show up here when we’re done. You can add your own any time.</p>
            </Notice>
          )}

          {muted && shown.length === 0 && (
            <Notice>
              <p className="text-lg font-semibold">We’ve stopped suggesting highlights on this tape.</p>
            </Notice>
          )}

          {listed.length > 0 && (
            <ul className="mt-4 flex flex-col gap-5">
              {listed.map((m) => (
                <li key={m.id}>
                  <MomentCard
                    tape={tape}
                    moment={m}
                    variant="compact"
                    selected={playing?.id === m.id}
                    onSelect={() => open(m.id)}
                    onHidden={() => {
                      if (!expanded) focusSoon('hidden-toggle')
                    }}
                  />
                </li>
              ))}
            </ul>
          )}

          {hiddenCount > 0 && (
            <p className="mt-4 flex items-center gap-1 text-base text-muted">
              {hiddenCount} hidden ·
              <button
                type="button"
                data-focus-id="hidden-toggle"
                aria-expanded={expanded}
                aria-label={`${expanded ? 'Collapse' : 'Show'} ${hiddenCount} hidden ${hiddenCount === 1 ? 'moment' : 'moments'}`}
                onClick={() => setShowHidden(!expanded)}
                className="min-h-11 cursor-pointer px-2 font-semibold text-accent underline underline-offset-4"
              >
                {expanded ? 'Hide' : 'Show'}
              </button>
            </p>
          )}

          {playing && shown.length > 1 && (
            <div className="mt-6">
              <Button onClick={next} className="w-full sm:w-auto">
                Next moment
              </Button>
            </div>
          )}

          {!playing && (
          <div className="mt-6">
            <Button
              ref={addButton}
              icon="add"
              aria-expanded={adding}
              onClick={() => setAdding(!adding)}
              className="w-full sm:w-auto"
            >
              Add a moment
            </Button>
          </div>
          )}

          {adding && !playing && (
            <div className="mt-4 rounded-2xl border border-line bg-white p-4 motion-safe:animate-fade-in">
              <h3 className="mb-3 text-lg font-semibold">New moment</h3>
              <MomentForm
                tapeLengthS={tape.lengthS}
                nameRef={addName}
                onCancel={() => {
                  setAdding(false)
                  addButton.current?.focus()
                }}
                onSave={(edit) => {
                  dispatch({ type: 'addMoment', tape: tape.id, edit })
                  setAdding(false)
                  announce(`${edit.title} added.`)
                  addButton.current?.focus()
                }}
              />
            </div>
          )}

          {!playing && tape.moments.length > 0 && (
            <p className="mt-6">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'setMuted', tape: tape.id, value: !muted })
                  announce(muted ? 'Suggestions are back on for this tape.' : 'We’ve stopped suggesting highlights on this tape.')
                }}
                className="min-h-11 cursor-pointer text-base text-muted underline underline-offset-4"
              >
                {muted ? 'Start suggesting highlights again' : 'Stop suggesting highlights on this tape'}
              </button>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="mt-4 rounded-2xl bg-soft p-5">{children}</div>
}
