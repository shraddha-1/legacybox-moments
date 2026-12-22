import { describe, expect, it } from 'vitest'
import { getTape, library } from './library'

describe('library', () => {
  it('never carries the answer key', () => {
    expect(JSON.stringify(library)).not.toContain('really')
    for (const t of library.tapes) expect('really' in t).toBe(false)
  })
  it('tape 1: label year wins, summary shown, three moments with mixed confidence', () => {
    const t = getTape(1)!
    expect(t.year?.text).toBe('1994, from your tape label')
    expect(t.summary).toMatch(/Christmas/)
    expect(t.moments.map((m) => m.level)).toEqual(['suggested', 'maybe', 'suggested'])
  })
  it('tape 2: nothing confident → says it was not sure, no summary, "Around" year', () => {
    const t = getTape(2)!
    expect(t.moments).toEqual([])
    expect(t.notSure).toBe(true)
    expect(t.summary).toBeNull()
    expect(t.year?.text).toBe('Around 2003')
  })
  it('tape 4: still working', () => {
    const t = getTape(4)!
    expect(t.working).toBe(true)
    expect(t.moments).toEqual([])
    expect(t.notSure).toBe(false)
  })
  it('tape 5: nothing found is not the same as "not sure"', () => {
    const t = getTape(5)!
    expect(t.moments).toEqual([])
    expect(t.notSure).toBe(false)
  })
  it('drops moments under 0.70 (tape 6: 0.69)', () => {
    expect(getTape(6)!.moments.map((m) => m.title)).toEqual(['Blowing out the candles', 'Sack race'])
  })
})
