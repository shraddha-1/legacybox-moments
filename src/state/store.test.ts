import { describe, expect, it } from 'vitest'
import { getTape } from '../data/library'
import { initialState, reducer } from './store'
import { resolveMoments } from './useMoments'

const tape = getTape(1)!
const first = (s = initialState) => resolveMoments(tape, s)[0]

describe('family choices win over the AI', () => {
  it('starts from the AI level', () => {
    expect(resolveMoments(tape, initialState).map((m) => m.state)).toEqual(['suggested', 'lowConfidence', 'suggested'])
  })
  it('keep → confirmed', () => {
    expect(first(reducer(initialState, { type: 'keep', id: '1:0' })).state).toBe('confirmed')
  })
  it('edit → changed, with the new title; undo restores the original', () => {
    const edited = reducer(initialState, { type: 'edit', id: '1:0', edit: { title: 'Presents!', startS: 252, lengthS: 40 } })
    expect(first(edited)).toMatchObject({ state: 'changed', title: 'Presents!', lengthS: 40 })
    expect(first(reducer(edited, { type: 'undoEdit', id: '1:0' }))).toMatchObject({ state: 'suggested', title: 'Opening presents' })
  })
  it('hide then show returns to the state it had', () => {
    const kept = reducer(initialState, { type: 'keep', id: '1:0' })
    const hidden = reducer(kept, { type: 'hide', id: '1:0' })
    expect(first(hidden).state).toBe('hidden')
    expect(first(reducer(hidden, { type: 'show', id: '1:0' })).state).toBe('confirmed')
  })
  it('stop suggesting leaves only the family’s own moments', () => {
    const muted = reducer(initialState, { type: 'setMuted', tape: 1, value: true })
    expect(resolveMoments(tape, muted)).toEqual([])
    const added = reducer(muted, { type: 'addMoment', tape: 1, edit: { title: 'Cake', startS: 60, lengthS: 20 } })
    expect(resolveMoments(tape, added).map((m) => [m.title, m.state, m.origin])).toEqual([['Cake', 'confirmed', 'family']])
  })
  it('renaming is a layer on top; undo removes it', () => {
    const named = reducer(initialState, { type: 'renameTape', tape: 1, name: 'Christmas' })
    expect(named.names).toEqual({ '1': 'Christmas' })
    expect(tape.label).toBe('XMAS 94') // the tape itself is untouched
    expect(reducer(named, { type: 'renameTape', tape: 1, name: undefined }).names).toEqual({})
  })
})
