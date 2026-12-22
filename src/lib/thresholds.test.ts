import { describe, expect, it } from 'vitest'
import { momentLevel, summaryAllowed, yearFromLabel, yearLine } from './thresholds'

describe('momentLevel', () => {
  it.each([
    [0.69, 'hidden'],
    [0.7, 'maybe'],
    [0.84, 'maybe'],
    [0.85, 'suggested'],
    [0.99, 'suggested'],
    [0.1, 'hidden'],
  ])('confidence %s → %s', (c, expected) => {
    expect(momentLevel(c)).toBe(expected)
  })
})

describe('summaryAllowed', () => {
  it('needs 0.85 or more', () => {
    expect(summaryAllowed(0.84)).toBe(false)
    expect(summaryAllowed(0.85)).toBe(true)
  })
})

describe('yearFromLabel', () => {
  it('reads a two-digit year', () => expect(yearFromLabel('XMAS 94')).toBe(1994))
  it('reads a two-digit 2000s year', () => expect(yearFromLabel('SUMMER 05')).toBe(2005))
  it('reads a four-digit year', () => expect(yearFromLabel('Beach 1991')).toBe(1991))
  it('does NOT read an ordinal as a year', () => expect(yearFromLabel('MOM & DAD 25TH')).toBeNull())
  it('ignores single digits', () => expect(yearFromLabel('KATE BDAY 6')).toBeNull())
  it('ignores labels with no number', () => {
    expect(yearFromLabel('DAD - MARCH')).toBeNull()
    expect(yearFromLabel('')).toBeNull()
  })
})

describe('yearLine', () => {
  it('lets the label win over the AI guess', () => {
    expect(yearLine('XMAS 94', { value: 1987, confidence: 0.41 })).toEqual({
      text: '1994, from your tape label',
      source: 'label',
    })
  })
  it('shows an exact year at 0.85', () => {
    expect(yearLine('BEACH', { value: 1991, confidence: 0.86 })?.text).toBe('1991')
  })
  it('says "Around" from 0.70 up to 0.84', () => {
    expect(yearLine('DAD - MARCH', { value: 2003, confidence: 0.77 })?.text).toBe('Around 2003')
    expect(yearLine('WEDDING', { value: 1982, confidence: 0.7 })?.text).toBe('Around 1982')
  })
  it('says nothing below 0.70, or with no estimate', () => {
    expect(yearLine('MOM & DAD 25TH', { value: 2006, confidence: 0.66 })).toBeNull()
    expect(yearLine('TV RECORDINGS', null)).toBeNull()
  })
})
