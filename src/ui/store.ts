import { useSyncExternalStore } from 'react'
import { hasTemplate } from '../content/registry'
import { type Attempt, initialState, type OpenWork, readState, type State } from '../engine/state'

const KEY = 'math-thinking-lab'
const knows = (id: string) => hasTemplate(id.split('#')[0]!)
const listeners = new Set<() => void>()

/** Shown to the learner when progress cannot be read or saved. */
let problem: string | null = null

const load = (): State => {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    return raw ? readState(JSON.parse(raw), knows) : initialState()
  } catch {
    if (raw) {
      try {
        localStorage.setItem(`${KEY}-damaged`, raw)
      } catch { /* the original stays in place until the next save */ }
      problem = 'Your saved progress could not be read. A copy is kept in this browser. Import a backup in Settings to continue from it.'
    } else problem = 'This browser does not allow storage. Your progress will be lost when you close the page.'
    return initialState()
  }
}
let state = load()
const emit = () => listeners.forEach((l) => l())

export const update = (change: (s: State) => Partial<State>) => {
  state = { ...state, ...change(state) }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    problem = 'Your last step could not be saved. Export your progress in Settings now.'
  }
  emit()
}
export const getState = () => state
/** Keeps unfinished work, so that a reload does not remove errors and hints from the evidence. */
export const keep = (id: string, w: OpenWork) => update((s) => ({ open: { ...s.open, [id]: w } }))
export const record = (a: Attempt) => update((s) => {
  const { [a.exercise]: _, ...open } = s.open
  return { attempts: [...s.attempts, a], open }
})
export const importState = (text: string) => {
  const next = readState(JSON.parse(text), knows)
  problem = null
  update(() => next)
}
export const resetState = () => update(() => initialState())

window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = load()
  emit()
})
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useStore = () => useSyncExternalStore(subscribe, getState)
export const useProblem = () => useSyncExternalStore(subscribe, () => problem)

export const useRoute = () => {
  const hash = useSyncExternalStore((l) => {
    window.addEventListener('hashchange', l)
    return () => window.removeEventListener('hashchange', l)
  }, () => window.location.hash)
  return hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
}
export const go = (path: string) => { window.location.hash = `/${path}` }
