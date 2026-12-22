import { useMemo } from 'react'
import type { Tape } from '../data/library'
import type { CardState } from '../components/SuggestionCard'
import { useStore } from './StoreProvider'
import type { StoreState } from './store'

/** A moment as the family sees it: AI suggestion + whatever the family did to it. */
export interface ResolvedMoment {
  id: string
  title: string
  startS: number
  lengthS: number
  state: CardState
  origin: 'ai' | 'family'
}

/**
 * Family choices always win over the AI: hidden > edited > kept > the AI's own level.
 * If the family asked us to stop suggesting on a tape, only their own moments remain.
 */
export function resolveMoments(tape: Tape, store: StoreState): ResolvedMoment[] {
  const aiMoments = store.muted[String(tape.id)] ? [] : tape.moments
  const fromAi: ResolvedMoment[] = aiMoments.map((m) => {
    const rec = store.moments[m.id]
    const edit = rec?.edit
    const state: CardState = rec?.hidden
      ? 'hidden'
      : edit
        ? 'changed'
        : rec?.kept
          ? 'confirmed'
          : m.level === 'maybe'
            ? 'lowConfidence'
            : 'suggested'
    return {
      id: m.id,
      title: edit?.title ?? m.title,
      startS: edit?.startS ?? m.startS,
      lengthS: edit?.lengthS ?? m.lengthS,
      state,
      origin: 'ai',
      hasEdit: !!edit,
    }
  })
  const fromFamily: ResolvedMoment[] = (store.added[String(tape.id)] ?? []).map((m) => ({
    id: m.id,
    title: m.title,
    startS: m.startS,
    lengthS: m.lengthS,
    state: m.hidden ? 'hidden' : 'confirmed',
    origin: 'family',
    hasEdit: false,
  }))
  return [...fromAi, ...fromFamily].sort((a, b) => a.startS - b.startS)
}

export function useMoments(tape: Tape): ResolvedMoment[] {
  const store = useStore()
  return useMemo(() => resolveMoments(tape, store), [tape, store])
}

/** Moments still on show (not hidden by the family). */
export const visibleMoments = (moments: ResolvedMoment[]) => moments.filter((m) => m.state !== 'hidden')
