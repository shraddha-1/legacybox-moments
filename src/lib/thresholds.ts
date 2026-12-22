/**
 * What the AI is allowed to show a family, and how.
 *
 * Principle: being wrong about a memory is worse than saying nothing. A made-up
 * "Grandpa carves the turkey" on the wrong tape is a small betrayal; a missing
 * suggestion costs the family one tap on "Add a moment". So the bar for showing
 * anything is high, and the wording gets more careful as confidence drops.
 *
 * Numbers are the model's own 0–1 score. They are NEVER shown to the family:
 * people read "78%" as a grade, not as "unsure". We turn them into words.
 */

/** At or above this, a moment is shown as "Suggested". */
const SUGGESTED_MIN = 0.85
/** At or above this (and below SUGGESTED_MIN), shown as "Maybe". Below it: not shown. */
const MAYBE_MIN = 0.7

/** A summary is a claim about the whole tape, so it needs the high bar. No "Maybe" for summaries. */
const SUMMARY_MIN = 0.85
/** An exact year needs the high bar. */
const YEAR_EXACT_MIN = 0.85
/** "Around 2003" is honest about being approximate, so it can use the lower bar. */
const YEAR_AROUND_MIN = 0.7

type MomentLevel = 'suggested' | 'maybe' | 'hidden'

/** `hidden` here means "the AI keeps quiet", not "the family hid it". */
export function momentLevel(confidence: number): MomentLevel {
  if (confidence >= SUGGESTED_MIN) return 'suggested'
  if (confidence >= MAYBE_MIN) return 'maybe'
  return 'hidden'
}

export function summaryAllowed(confidence: number): boolean {
  return confidence >= SUMMARY_MIN
}

/**
 * Pull a year out of a tape label such as "XMAS 94" → 1994.
 * The family wrote the label, so it beats any guess by the AI.
 *
 * Accepts a standalone 4-digit year (1950–2029) or a standalone 2-digit year.
 * Does NOT treat "MOM & DAD 25TH" as a year: "25TH" is an ordinal (an
 * anniversary), not a date. A digit run glued to letters is not a year.
 * Two-digit years: 30–99 → 19xx, 00–29 → 20xx (tapes run roughly 1980–2010).
 */
export function yearFromLabel(label: string): number | null {
  const tokens = label.toUpperCase().match(/[A-Z0-9']+/g) ?? []
  for (const raw of tokens) {
    const token = raw.replace(/^'/, '')
    if (/^(19[5-9]\d|20[0-2]\d)$/.test(token)) return Number(token)
    if (/^\d{2}$/.test(token)) {
      const n = Number(token)
      return n >= 30 ? 1900 + n : 2000 + n
    }
  }
  return null
}

export interface YearLine {
  text: string
  source: 'label' | 'exact' | 'around'
}

/** The year line under the tape title, or null when we should say nothing. */
export function yearLine(
  label: string,
  estimate: { value: number; confidence: number } | null | undefined,
): YearLine | null {
  const fromLabel = yearFromLabel(label)
  if (fromLabel !== null) return { text: `${fromLabel}, from your tape label`, source: 'label' }
  if (!estimate) return null
  if (estimate.confidence >= YEAR_EXACT_MIN) return { text: String(estimate.value), source: 'exact' }
  if (estimate.confidence >= YEAR_AROUND_MIN) return { text: `Around ${estimate.value}`, source: 'around' }
  return null
}
