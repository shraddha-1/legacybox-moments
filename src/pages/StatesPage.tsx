import { useReducer, useState } from 'react'
import { SuggestionCard, type CardState } from '../components/SuggestionCard'
import { getTape, library } from '../data/library'
import { initialState, reducer, type StoreState } from '../state/store'
import { resolveMoments } from '../state/useMoments'

/**
 * The "storybook" page: the five card states side by side, live. Each one has
 * its own little store, so you can press its buttons without touching real data.
 */
const tape = getTape(1)!

interface Story {
  state: CardState
  momentIndex: number
  title: string
  blurb: string
  actions: string
  reads: string
  seed: StoreState
}

const edited = (i: number) => ({
  title: 'Opening the presents',
  startS: tape.moments[i].startS,
  lengthS: tape.moments[i].lengthS,
})

const STORIES: Story[] = [
  {
    state: 'suggested',
    momentIndex: 0,
    title: 'Suggested',
    blurb: 'The AI is fairly sure. Thumbnail with length, title, where it is in the tape, and “Suggested”.',
    actions: 'Keep, Edit, Hide',
    reads: '“Suggested: Opening presents”',
    seed: initialState,
  },
  {
    state: 'lowConfidence',
    momentIndex: 1,
    title: 'Low confidence',
    blurb: 'The AI is less sure, so it says “Maybe”. Same actions: the family decides.',
    actions: 'Keep, Edit, Hide',
    reads: '“Possibly: A dog crosses the room”',
    seed: initialState,
  },
  {
    state: 'confirmed',
    momentIndex: 0,
    title: 'Confirmed',
    blurb: 'A person said yes. The sparkle goes away: it is now the family’s moment, not the AI’s.',
    actions: 'Edit, Hide',
    reads: '“Opening presents”, then “Kept by Kate”',
    seed: { ...initialState, moments: { '1:0': { kept: true } } },
  },
  {
    state: 'changed',
    momentIndex: 0,
    title: 'Changed',
    blurb: 'A person edited it. Their words win. The original suggestion is still underneath and can come back.',
    actions: 'Edit, Hide, Undo edit',
    reads: '“Opening the presents”, then “Edited by Kate”',
    seed: { ...initialState, moments: { '1:0': { edit: edited(0) } } },
  },
  {
    state: 'hidden',
    momentIndex: 2,
    title: 'Hidden',
    blurb: 'Collapsed to one quiet row. Nothing is deleted.',
    actions: 'Show again',
    reads: '“Hidden: Grandpa carves the turkey”',
    seed: { ...initialState, moments: { '1:2': { hidden: true } } },
  },
]

function StoryCard({ story, index }: { story: Story; index: number }) {
  const [run, setRun] = useState(0)
  return (
    <li className="min-w-0 rounded-3xl border border-line bg-white p-5">
      <p className="text-base font-semibold text-muted">State {index + 1} of 5</p>
      <h2 className="text-2xl font-semibold">{story.title}</h2>
      <p className="mt-1 font-mono text-base text-muted">state=&quot;{story.state}&quot;</p>
      <p className="mt-3 text-base">{story.blurb}</p>
      <div className="mt-5">
        <LiveCard key={run} story={story} />
      </div>
      <dl className="mt-5 space-y-1 text-base">
        <div className="flex gap-2">
          <dt className="font-semibold">Actions:</dt>
          <dd>{story.actions}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="font-semibold">Screen reader:</dt>
          <dd>{story.reads}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={() => setRun(run + 1)}
        className="mt-3 min-h-11 cursor-pointer text-base text-muted underline underline-offset-4"
      >
        Reset this card
      </button>
    </li>
  )
}

function LiveCard({ story }: { story: Story }) {
  const [store, dispatch] = useReducer(reducer, story.seed)
  const base = tape.moments[story.momentIndex]
  const m = resolveMoments(tape, store).find((x) => x.id === base.id)!
  return (
    <SuggestionCard
      state={m.state}
      title={m.title}
      startS={m.startS}
      lengthS={m.lengthS}
      tapeLengthS={tape.lengthS}
      person={library.person}
      thumbSeed={m.id}
      onKeep={() => dispatch({ type: 'keep', id: m.id })}
      onHide={() => dispatch({ type: 'hide', id: m.id })}
      onShow={() => dispatch({ type: 'show', id: m.id })}
      onEdit={(edit) => dispatch({ type: 'edit', id: m.id, edit })}
      onUndoEdit={() => dispatch({ type: 'undoEdit', id: m.id })}
    />
  )
}

export function StatesPage() {
  return (
    <div className="mx-auto max-w-[1200px]">
      <h1 className="text-3xl font-bold tracking-tight">Card states</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">
        The five states of one component, <span className="font-mono">&lt;SuggestionCard /&gt;</span>. Every card works: try
        Hide, Keep and Edit with the keyboard. Each card has its own sandbox and doesn’t change the real tapes.
      </p>
      <ol className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 min-[1400px]:grid-cols-3">
        {STORIES.map((s, i) => (
          <StoryCard key={s.state} story={s} index={i} />
        ))}
      </ol>
    </div>
  )
}
