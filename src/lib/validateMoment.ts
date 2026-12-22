import { formatTime, parseTime } from './time'

export interface MomentValues {
  title: string
  startS: number
  lengthS: number
}

export type Field = 'title' | 'start' | 'end'

/** Pure so it can be tested on its own. Messages are plain and say how to fix it. */
export function validateMoment(
  input: { title: string; start: string; end: string },
  tapeLengthS: number,
): { errors: Partial<Record<Field, string>>; values?: MomentValues } {
  const errors: Partial<Record<Field, string>> = {}
  const title = input.title.trim()
  const start = parseTime(input.start)
  const end = parseTime(input.end)
  const tapeLength = formatTime(tapeLengthS)

  if (!title) errors.title = 'Please give this moment a name.'
  if (start === null) errors.start = 'Please write the start like 0:04:12 (hours, minutes, seconds).'
  else if (start >= tapeLengthS) errors.start = `This tape is only ${tapeLength} long. Please pick an earlier start.`
  if (end === null) errors.end = 'Please write the end like 0:04:50 (hours, minutes, seconds).'
  else if (end > tapeLengthS) errors.end = `This tape is only ${tapeLength} long. Please pick an earlier end.`
  else if (start !== null && end <= start) errors.end = 'The end needs to come after the start.'

  if (Object.keys(errors).length || start === null || end === null) return { errors }
  return { errors, values: { title, startS: start, lengthS: end - start } }
}

