import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
// @ts-expect-error The server is plain JavaScript, so it runs without a build.
import { createApi, openStore } from './api.mjs'

const origin = 'https://lab.test'
let server: Server, store: ReturnType<typeof openStore>, base: string
beforeEach(async () => {
  store = openStore(':memory:')
  server = createApi(store, { origin })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
})
afterEach(() => new Promise((r) => server.close(r)))

const call = async (method: string, path: string, body?: unknown, cookie = '', headers: Record<string, string> = {}) => {
  const r = await fetch(`${base}/${path}`, { method, headers: { origin, 'content-type': 'application/json', cookie, ...headers }, ...(body !== undefined && { body: JSON.stringify(body) }) })
  return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie') ?? '' }
}
const join = async (name: string) => (await call('POST', 'invite', { token: store.add(name), password: 'three quiet green rods' })).cookie.split(';')[0]!
const state = { version: 1, attempts: [] }

describe('accounts', () => {
  it('lets the learner choose a password with a link that works once', async () => {
    const token = store.add('ana')
    expect((await call('POST', 'invite', { token })).data).toEqual({ username: 'ana' })
    expect((await call('POST', 'invite', { token, password: 'short' })).status).toBe(400)
    const first = await call('POST', 'invite', { token, password: 'three quiet green rods' })
    expect(first.cookie).toMatch(/HttpOnly; SameSite=Strict; .*Secure/)
    expect((await call('POST', 'invite', { token, password: 'another long password' })).status).toBe(404)
    expect((await call('POST', 'session', { username: 'ANA', password: 'three quiet green rods' })).data).toEqual({ username: 'ana' })
    expect((await call('POST', 'session', { username: 'ana', password: 'wrong' })).status).toBe(401)
  })
  it('refuses an account without a password and an unknown account in the same way', async () => {
    store.add('ana')
    const [a, b] = [await call('POST', 'session', { username: 'ana', password: '' }), await call('POST', 'session', { username: 'nobody', password: '' })]
    expect([a.status, a.data]).toEqual([401, b.data])
  })
  it('stops after ten wrong passwords', async () => {
    await join('ana')
    for (let i = 0; i < 10; i++) expect((await call('POST', 'session', { username: 'ana', password: `no ${i}` })).status).toBe(401)
    expect((await call('POST', 'session', { username: 'ana', password: 'three quiet green rods' })).status).toBe(429)
  })
  it('does not store tokens or passwords as text', async () => {
    const cookie = await join('ana')
    const all = JSON.stringify([store.db.prepare('SELECT * FROM users').all(), store.db.prepare('SELECT * FROM sessions').all()])
    expect(all).not.toContain(cookie.split('=')[1])
    expect(all).not.toContain('three quiet')
  })
  it('ends all sessions after a reset and removes progress with the account', async () => {
    const cookie = await join('ana')
    store.reset('ana')
    expect((await call('GET', 'progress', undefined, cookie)).status).toBe(401)
    store.remove('ana')
    expect(store.list()).toEqual([])
  })
})

describe('progress', () => {
  it('needs a session and keeps learners apart', async () => {
    expect((await call('GET', 'progress')).status).toBe(401)
    const [ana, leo] = [await join('ana'), await join('leo')]
    expect((await call('PUT', 'progress', { rev: 0, state }, ana)).data).toEqual({ username: 'ana', rev: 1 })
    expect((await call('GET', 'progress', undefined, ana)).data).toEqual({ username: 'ana', rev: 1, state })
    expect((await call('GET', 'progress', undefined, leo)).data).toEqual({ username: 'leo', rev: 0, state: null })
  })
  it('does not overwrite the work of another device', async () => {
    const ana = await join('ana')
    await call('PUT', 'progress', { rev: 0, state }, ana)
    expect((await call('PUT', 'progress', { rev: 0, state }, ana)).status).toBe(409)
  })
  it('refuses other sites, other formats and signed-out browsers', async () => {
    const ana = await join('ana')
    expect((await call('PUT', 'progress', { rev: 0, state }, ana, { origin: 'https://evil.test' })).status).toBe(403)
    expect((await call('PUT', 'progress', { rev: 0, state }, ana, { 'content-type': 'text/plain' })).status).toBe(415)
    expect((await call('PUT', 'progress', { rev: 0, state: {} }, ana)).status).toBe(400)
    await call('DELETE', 'session', undefined, ana)
    expect((await call('GET', 'progress', undefined, ana)).status).toBe(401)
  })
})
