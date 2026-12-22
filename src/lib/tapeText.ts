import type { Tape } from '../data/library'

/** What a tape is called: the family's name if they gave one, else its label, else "Tape 4". */
export const tapeName = (t: Tape, renamed?: string) => renamed || t.label || `Tape ${t.id}`

/** The tape's own label, shown under a family name. Null when there is nothing to show. */
export const originalLabel = (t: Tape, renamed?: string) => (renamed && t.label ? t.label : null)

/**
 * One plain status line per tape. `count` = moments the family can see right now.
 * Says what is true, in order: moments found, still working, AI wasn't sure,
 * the family hid everything, or there was nothing.
 */
export function statusLine(tape: Tape, count: number, muted = false): string {
  // The family asked to pick highlights themselves on this tape: anything shown is theirs.
  if (muted) return count > 0 ? (count === 1 ? '1 moment you added' : `${count} moments you added`) : 'You’ll pick the highlights'
  if (count > 0) return count === 1 ? '1 moment found' : `${count} moments found`
  if (tape.working) return 'Ready to watch. Still looking for moments.'
  if (tape.notSure) return 'We weren’t sure enough to suggest anything'
  if (tape.moments.length > 0) return 'All moments hidden'
  return 'No family moments found'
}

export type TapeFilter = 'all' | 'found' | 'looking' | 'nothing' | 'mine'

export const FILTERS: { id: TapeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'found', label: 'Moments found' },
  { id: 'looking', label: 'Still looking' },
  { id: 'nothing', label: 'Nothing suggested' },
  { id: 'mine', label: 'You’ll pick' },
]

/** Which filter chip a tape belongs to (besides "All"). Matches the status line. */
export function tapeFilter(tape: Tape, count: number, muted: boolean): Exclude<TapeFilter, 'all'> {
  if (muted && count === 0) return 'mine'
  if (count > 0) return 'found'
  if (tape.working && !muted) return 'looking'
  return 'nothing'
}
