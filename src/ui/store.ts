import { useSyncExternalStore } from 'react'
import { hasTemplate } from '../content/registry'
import { type Attempt, initialState, type OpenWork, readState, type State } from '../engine/state'
import { merge } from '../engine/sync'

/* Progress always lives in this browser first. With an account, a copy also goes to the server. */

const GUEST = 'math-thinking-lab'
const USER = `${GUEST}-user`
const keyOf = (name: string | null) => (name ? `${GUEST}:${name}` : GUEST)
const linkOf = (name: string) => `${keyOf(name)}:link`
const knows = (id: string) => hasTemplate(id.split('#')[0]!)
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const store = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* `save` reports a full or blocked storage */ }
}

/** Shown to the learner when progress cannot be read or saved. */
let problem: string | null = null

const load = (key: string): State => {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
    return raw ? readState(JSON.parse(raw), knows) : initialState()
  } catch {
    if (raw) {
      store(`${key}-damaged`, raw)
      problem = 'Your saved progress could not be read. A copy is kept in this browser. Import a backup in Settings to continue from it.'
    } else problem = 'This browser does not allow storage. Your progress will be lost when you close the page.'
    return initialState()
  }
}

export type Sync = 'saved' | 'saving' | 'offline' | 'signed-out'
export interface Account {
  username: string
  sync: Sync
}
let username = stored(USER)
let account: Account | null = username ? { username, sync: 'saving' } : null
let state = load(keyOf(username))
/** `rev` is the server version under this state. `dirty` means that this browser has work that the server does not have. */
const readLink = (name: string): { rev: number; dirty: boolean } => {
  try {
    const l = JSON.parse(stored(linkOf(name)) ?? '')
    if (Number.isInteger(l.rev)) return { rev: l.rev, dirty: l.dirty === true }
  } catch { /* a new browser */ }
  return { rev: 0, dirty: false }
}
let link = username ? readLink(username) : { rev: 0, dirty: false }
const setLink = (l: typeof link) => {
  link = l
  if (username) store(linkOf(username), JSON.stringify(l))
}
const setSync = (sync: Sync) => {
  if (account && account.sync !== sync) account = { ...account, sync }
  emit()
}

const save = () => {
  try {
    localStorage.setItem(keyOf(username), JSON.stringify(state))
  } catch {
    problem = 'Your last step could not be saved. Export your progress in Settings now.'
  }
}
export const update = (change: (s: State) => Partial<State>) => {
  state = { ...state, ...change(state) }
  save()
  if (username) {
    setLink({ ...link, dirty: true })
    if (account?.sync === 'saved') account = { ...account, sync: 'saving' }
    schedule()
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
  update((s) => ({ ...next, epoch: s.epoch + 1 }))
}
export const resetState = () => update((s) => ({ ...initialState(), epoch: s.epoch + 1 }))

/* ---------- Account ---------- */

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
const api = async (method: string, path: string, body?: unknown, keepalive = false) => {
  let r: Response
  try {
    r = await fetch(`/api/${path}`, { method, keepalive, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) })
  } catch {
    throw new ApiError(0, 'There is no connection to the server. Try again later.')
  }
  const data = await r.json().catch(() => ({})) as Record<string, unknown>
  if (!r.ok) throw new ApiError(r.status, typeof data.error === 'string' ? data.error : 'The server does not answer now. Try again later.')
  return data
}

let timer: ReturnType<typeof setTimeout> | undefined
const schedule = (wait = 1500) => {
  clearTimeout(timer)
  timer = setTimeout(() => void synchronize(), wait)
}
let running: Promise<void> | null = null

/** Reads the server version, joins it with local work, and saves the result. One run at a time. */
export const synchronize = (): Promise<void> => {
  running ??= run().finally(() => { running = null })
  return running
}
const run = async () => {
  const name = username
  if (!name) return
  clearTimeout(timer)
  try {
    if (link.dirty) setSync('saving')
    for (let tries = 0; tries < 4; tries++) {
      const remote = await api('GET', 'progress') as { username: string; rev: number; state: unknown }
      if (username !== name) return
      // Another account uses this browser now. Its progress must not mix with this one.
      if (remote.username.toLowerCase() !== name.toLowerCase()) return setSync('signed-out')
      if (remote.rev !== link.rev) {
        const theirs = remote.state ? readState(remote.state, knows) : initialState()
        state = link.dirty ? merge(state, theirs) : theirs
        save()
        setLink({ rev: remote.rev, dirty: link.dirty })
      }
      if (!link.dirty) return setSync('saved')
      const sent = state
      try {
        const { rev } = await api('PUT', 'progress', { rev: link.rev, state: sent }) as { rev: number }
        if (username !== name) return
        setLink({ rev, dirty: state !== sent })
        if (state === sent) return setSync('saved')
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 409) throw e
      }
    }
    schedule()
  } catch (e) {
    if (username !== name) return
    setSync(e instanceof ApiError && e.status === 401 ? 'signed-out' : 'offline')
  }
}

const enter = async (name: string) => {
  username = name
  store(USER, name)
  link = readLink(name)
  state = load(keyOf(name))
  account = { username: name, sync: 'saving' }
  emit()
  await synchronize()
}
export const signIn = async (name: string, password: string) => enter((await api('POST', 'session', { username: name, password })).username as string)
export const readInvite = async (token: string) => (await api('POST', 'invite', { token })).username as string
export const acceptInvite = async (token: string, password: string) => enter((await api('POST', 'invite', { token, password })).username as string)
/** Removes the copy of this account from the browser. It refuses while some work exists only here. */
export const signOut = async () => {
  await synchronize()
  if (link.dirty) throw new ApiError(0, 'Some work is not on the server yet. Connect to the internet or sign in again, then sign out.')
  await api('DELETE', 'session').catch((e: unknown) => { if (account?.sync !== 'signed-out') throw e })
  const name = username!
  store(keyOf(name), null)
  store(linkOf(name), null)
  store(USER, null)
  username = null
  account = null
  state = load(GUEST)
  emit()
}
/** Work that somebody did in this browser before they signed in. */
export const guestWork = (): number => (username ? load(GUEST).attempts.length : 0)
export const adoptGuestWork = () => {
  const guest = load(GUEST)
  update((s) => merge(s, { ...guest, epoch: s.epoch }))
  store(GUEST, null)
  emit()
}

if (username) void synchronize()
window.addEventListener('online', () => void synchronize())
document.addEventListener('visibilitychange', () => void synchronize())
setInterval(() => { if (account?.sync === 'offline') void synchronize() }, 30_000)
window.addEventListener('storage', (e) => {
  if (e.key === USER) return window.location.reload()
  if (username && e.key === linkOf(username)) link = readLink(username)
  if (e.key !== keyOf(username)) return
  state = load(keyOf(username))
  emit()
})

export const useStore = () => useSyncExternalStore(subscribe, getState)
export const useProblem = () => useSyncExternalStore(subscribe, () => problem)
export const useAccount = () => useSyncExternalStore(subscribe, () => account)

export const useRoute = () => {
  const hash = useSyncExternalStore((l) => {
    window.addEventListener('hashchange', l)
    return () => window.removeEventListener('hashchange', l)
  }, () => window.location.hash)
  return hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
}
export const go = (path: string) => { window.location.hash = `/${path}` }
