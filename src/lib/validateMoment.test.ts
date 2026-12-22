import { describe, expect, it } from 'vitest'
import { validateMoment } from './validateMoment'

const TAPE = 7080 // 1:58:00

describe('validateMoment', () => {
  it('accepts a good moment', () => {
    const r = validateMoment({ title: ' Presents ', start: '0:04:12', end: '0:04:50' }, TAPE)
    expect(r.errors).toEqual({})
    expect(r.values).toEqual({ title: 'Presents', startS: 252, lengthS: 38 })
  })
  it('needs a name', () => {
    expect(validateMoment({ title: '  ', start: '0:01:00', end: '0:02:00' }, TAPE).errors.title).toBeTruthy()
  })
  it('needs the end after the start', () => {
    expect(validateMoment({ title: 'x', start: '0:05:00', end: '0:05:00' }, TAPE).errors.end).toMatch(/after the start/)
    expect(validateMoment({ title: 'x', start: '0:05:00', end: '0:04:00' }, TAPE).errors.end).toMatch(/after the start/)
  })
  it('keeps the end inside the tape', () => {
    expect(validateMoment({ title: 'x', start: '1:57:00', end: '1:58:01' }, TAPE).errors.end).toMatch(/1:58:00/)
    expect(validateMoment({ title: 'x', start: '1:57:00', end: '1:58:00' }, TAPE).errors.end).toBeUndefined()
  })
  it('keeps the start inside the tape', () => {
    expect(validateMoment({ title: 'x', start: '2:00:00', end: '2:00:30' }, TAPE).errors.start).toBeTruthy()
  })
  it('explains a badly written time', () => {
    expect(validateMoment({ title: 'x', start: 'soon', end: '0:01:00' }, TAPE).errors.start).toMatch(/like 0:04:12/)
  })
})
