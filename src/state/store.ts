/**
 * What the family has done, layered on top of what the AI suggested.
 * The tape itself never changes. Family choices always win over the AI.
 * Keyed by moment id (`${tape}:${index}`); persisted to localStorage.
 */

export interface Edit {
  title: string
  startS: number
  lengthS: number
}

interface MomentRecord {
  kept?: boolean
  hidden?: boolean
  edit?: Edit
}

interface AddedMoment extends Edit {
  id: string
  hidden?: boolean
}

export interface StoreState {
  moments: Record<string, MomentRecord>
  /** Moments the family added by hand, per tape id. */
  added: Record<string, AddedMoment[]>
  /** Tapes the family made private. */
  privateTapes: Record<string, true>
  /** What the family wrote about a tape ("Describe it"). */
  descriptions: Record<string, string>
  /** Tapes where the family asked us to stop suggesting highlights. */
  muted: Record<string, true>
  /**
   * Names the family gave their tapes. A layer on top: the tape's own label is never
   * changed, and the year is still read from that original label.
   */
  names: Record<string, string>
}

export type Action =
  | { type: 'keep'; id: string }
  | { type: 'hide'; id: string }
  | { type: 'show'; id: string }
  | { type: 'edit'; id: string; edit: Edit }
  | { type: 'undoEdit'; id: string }
  | { type: 'addMoment'; tape: number; edit: Edit }
  | { type: 'setPrivate'; tape: number; value: boolean }
  | { type: 'describe'; tape: number; text: string }
  | { type: 'setMuted'; tape: number; value: boolean }
  /** `name: undefined` removes the family's name, so the label shows again. */
  | { type: 'renameTape'; tape: number; name: string | undefined }

export const initialState: StoreState = { moments: {}, added: {}, privateTapes: {}, descriptions: {}, muted: {}, names: {} }

const STORAGE_KEY = 'legacybox-moments:v1'

export function loadState(): StoreState {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (parsed && typeof parsed === 'object') return { ...initialState, ...parsed }
  } catch {
    /* corrupted or unavailable storage: start fresh */
  }
  return initialState
}

export function saveState(state: StoreState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* private mode or full: the app still works, it just won't remember */
  }
}

const patch = (state: StoreState, id: string, p: Partial<MomentRecord>): StoreState => ({
  ...state,
  moments: { ...state.moments, [id]: { ...state.moments[id], ...p } },
})

export function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case 'keep':
      return patch(state, action.id, { kept: true })
    case 'hide':
      return setHidden(state, action.id, true)
    case 'show':
      return setHidden(state, action.id, false)
    case 'edit':
      return patchEdit(state, action.id, action.edit)
    case 'undoEdit':
      return patchEdit(state, action.id, undefined)
    case 'addMoment': {
      const key = String(action.tape)
      const list = state.added[key] ?? []
      const id = `${action.tape}:added-${list.length + 1}`
      return { ...state, added: { ...state.added, [key]: [...list, { id, ...action.edit }] } }
    }
    case 'setPrivate': {
      const next = { ...state.privateTapes }
      if (action.value) next[String(action.tape)] = true
      else delete next[String(action.tape)]
      return { ...state, privateTapes: next }
    }
    case 'setMuted': {
      const next = { ...state.muted }
      if (action.value) next[String(action.tape)] = true
      else delete next[String(action.tape)]
      return { ...state, muted: next }
    }
    case 'renameTape': {
      const names = { ...state.names }
      if (action.name) names[String(action.tape)] = action.name
      else delete names[String(action.tape)]
      return { ...state, names }
    }
    case 'describe':
      return { ...state, descriptions: { ...state.descriptions, [String(action.tape)]: action.text } }
  }
}

// Moments the family added live in `added`; everything else in `moments`.
function isAdded(id: string) {
  return id.includes(':added-')
}
function updateAdded(state: StoreState, id: string, fn: (m: AddedMoment) => AddedMoment): StoreState {
  const tape = id.split(':')[0]
  return { ...state, added: { ...state.added, [tape]: (state.added[tape] ?? []).map((m) => (m.id === id ? fn(m) : m)) } }
}
function setHidden(state: StoreState, id: string, hidden: boolean): StoreState {
  return isAdded(id) ? updateAdded(state, id, (m) => ({ ...m, hidden })) : patch(state, id, { hidden })
}
function patchEdit(state: StoreState, id: string, edit: Edit | undefined): StoreState {
  if (isAdded(id)) return edit ? updateAdded(state, id, (m) => ({ ...m, ...edit })) : state
  return patch(state, id, { edit })
}
