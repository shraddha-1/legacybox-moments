import { library, type Tape } from '../data/library'
import { focusSoon } from '../lib/focus'
import { useDispatch } from '../state/StoreProvider'
import type { ResolvedMoment } from '../state/useMoments'
import { SuggestionCard, type SuggestionCardProps } from './SuggestionCard'

interface Props extends Pick<SuggestionCardProps, 'variant' | 'caption' | 'selected' | 'onSelect' | 'onHidden' | 'headingLevel'> {
  tape: Tape
  moment: ResolvedMoment
  className?: string
}

/** SuggestionCard wired to the store. The card itself stays prop-driven. */
export function MomentCard({ tape, moment, className, ...rest }: Props) {
  const dispatch = useDispatch()
  const id = moment.id
  return (
    <SuggestionCard
      {...rest}
      state={moment.state}
      origin={moment.origin}
      title={moment.title}
      startS={moment.startS}
      lengthS={moment.lengthS}
      tapeLengthS={tape.lengthS}
      person={library.person}
      thumbSeed={id}
      focusKey={id}
      className={className}
      onKeep={() => dispatch({ type: 'keep', id })}
      onHide={() => dispatch({ type: 'hide', id })}
      onShow={() => {
        dispatch({ type: 'show', id })
        // The card may have been removed from the page while hidden (toast Undo): find its Hide button when it is back.
        focusSoon(`${id}-hide`)
      }}
      onEdit={(edit) => dispatch({ type: 'edit', id, edit })}
      onUndoEdit={() => dispatch({ type: 'undoEdit', id })}
    />
  )
}
