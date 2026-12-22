import raw from './library.json'
import { parseTime } from '../lib/time'
import { momentLevel, summaryAllowed, yearLine, type YearLine } from '../lib/thresholds'

/**
 * The only place library.json is read.
 *
 * IMPORTANT: every tape in the JSON has a `really` field. That is the answer
 * key for the people reviewing this work sample: what is truly on each tape.
 * The product must never read or show it, so it is stripped here, before
 * anything else sees the data, and it is not part of the types below.
 */

interface RawMoment {
  at: string
  length_s: number
  title: string
  confidence: number
}
interface RawTape {
  tape: number
  label: string
  length: string
  ai_status: 'done' | 'working'
  estimated_year?: { value: number; confidence: number } | null
  summary?: { text: string; confidence: number } | null
  moments?: RawMoment[]
  really?: unknown
}

export interface Moment {
  /** Stable key: `${tape}:${index}` where index is the position in the source data. */
  id: string
  title: string
  startS: number
  lengthS: number
  /** "suggested" → ✦ Suggested, "maybe" → ✦ Maybe. Moments below the bar never get here. */
  level: 'suggested' | 'maybe'
}

export interface Tape {
  id: number
  label: string
  lengthS: number
  working: boolean
  year: YearLine | null
  /** Only set if the AI was sure enough to say it. */
  summary: string | null
  /** Moments allowed through the thresholds, in order of where they are in the tape. */
  moments: Moment[]
  /** The AI had moments but none were good enough to show. */
  notSure: boolean
}

function toTape(r: RawTape): Tape {
  // Strip the answer key. Do not read `really`.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { really: _stripped, ...t } = r
  const rawMoments = t.moments ?? []
  const moments: Moment[] = rawMoments
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => momentLevel(m.confidence) !== 'hidden')
    .map(({ m, i }) => ({
      id: `${t.tape}:${i}`,
      title: m.title,
      startS: parseTime(m.at) ?? 0,
      lengthS: m.length_s,
      level: momentLevel(m.confidence) as 'suggested' | 'maybe',
    }))
    .sort((a, b) => a.startS - b.startS)
  return {
    id: t.tape,
    label: t.label,
    lengthS: parseTime(t.length) ?? 0,
    working: t.ai_status === 'working',
    year: yearLine(t.label, t.estimated_year),
    summary: t.summary && summaryAllowed(t.summary.confidence) ? t.summary.text : null,
    moments,
    notSure: rawMoments.length > 0 && moments.length === 0,
  }
}

/** "Maureen Brennan (Kate's mother, 78, watches on an iPad)" → name + relation. Age and device are not shown. */
function toPerson(entry: string) {
  const m = entry.match(/^(.*?)\s*\(([^,)]*)/)
  return { name: (m?.[1] ?? entry).trim(), relation: m?.[2]?.trim() ?? '' }
}

export const library = {
  family: raw.family,
  /** Full name of whoever ordered the tapes. */
  orderedBy: raw.ordered_by,
  invited: raw.invited.map(toPerson),
  /** First name of whoever ordered the tapes, e.g. "Kate". Used for "Kept by Kate". */
  person: raw.ordered_by.split(' ')[0],
  tapes: (raw.tapes as RawTape[]).map(toTape),
}

export const getTape = (id: number) => library.tapes.find((t) => t.id === id)
