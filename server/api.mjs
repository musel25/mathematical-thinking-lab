/**
 * Accounts and progress for the Mathematical Thinking Lab. Node only, no dependencies.
 *
 *   node api.mjs serve
 *   node api.mjs add <username>      creates an account and prints a link to choose the password
 *   node api.mjs reset <username>    prints a new link and ends all sessions
 *   node api.mjs list
 *   node api.mjs remove <username>   deletes the account and its progress
 *
 * Nobody can register from the website.
 */
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const DAY = 86_400_000
const SESSION = 90 * DAY
const INVITE = 14 * DAY
const LIMIT = 8 * 1024 * 1024
const derive = promisify(scrypt)
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

const digest = (token) => createHash('sha256').update(token).digest('hex')
const hashPassword = async (password) => {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(password.normalize('NFKC'), salt, 32, COST)).toString('hex')}`
}
const EMPTY = `${'00'.repeat(16)}:${'00'.repeat(32)}`
const matches = async (password, stored) => {
  const [salt, hash] = (stored ?? EMPTY).split(':')
  const given = await derive(password.normalize('NFKC'), Buffer.from(salt, 'hex'), 32, COST)
  return timingSafeEqual(given, Buffer.from(hash, 'hex')) && stored !== null && stored !== undefined
}

export const openStore = (path) => {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT,
      invite TEXT UNIQUE, invite_until INTEGER, rev INTEGER NOT NULL DEFAULT 0, state TEXT, saved_at INTEGER);
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, until INTEGER NOT NULL);
  `)
  const invite = (name) => {
    const token = randomBytes(24).toString('base64url')
    const done = db.prepare('UPDATE users SET invite = ?, invite_until = ? WHERE name = ?').run(digest(token), Date.now() + INVITE, name)
    if (!done.changes) throw new Error(`There is no account "${name}".`)
    return token
  }
  return {
    db,
    add(name) {
      if (!/^[a-z0-9][a-z0-9._-]{1,30}$/i.test(name)) throw new Error('Use 2 to 31 letters, digits, dots, hyphens or underscores.')
      if (db.prepare('SELECT 1 FROM users WHERE name = ?').get(name)) throw new Error(`The account "${name}" exists. Use reset for a new link.`)
      db.prepare('INSERT INTO users (name) VALUES (?)').run(name)
      return invite(name)
    },
    reset(name) {
      const token = invite(name)
      db.prepare('DELETE FROM sessions WHERE user = (SELECT id FROM users WHERE name = ?)').run(name)
      return token
    },
    remove(name) {
      if (!db.prepare('DELETE FROM users WHERE name = ?').run(name).changes) throw new Error(`There is no account "${name}".`)
    },
    list: () => db.prepare('SELECT name, password IS NOT NULL AS active, rev, saved_at FROM users ORDER BY name').all(),
    invited: (token) => db.prepare('SELECT id, name FROM users WHERE invite = ? AND invite_until > ?').get(digest(token), Date.now()),
    /** The link works once. The WHERE clause decides if two requests arrive together. */
    async accept(token, password) {
      const hash = await hashPassword(password)
      const user = db.prepare('UPDATE users SET password = ?, invite = NULL, invite_until = NULL WHERE invite = ? AND invite_until > ? RETURNING id, name').get(hash, digest(token), Date.now())
      if (user) db.prepare('DELETE FROM sessions WHERE user = ?').run(user.id)
      return user
    },
    async verify(name, password) {
      const user = db.prepare('SELECT id, name, password FROM users WHERE name = ?').get(name)
      return (await matches(password, user?.password)) ? user : null
    },
    signIn(user) {
      const token = randomBytes(32).toString('base64url')
      db.prepare('DELETE FROM sessions WHERE until < ?').run(Date.now())
      db.prepare('INSERT INTO sessions (token, user, until) VALUES (?, ?, ?)').run(digest(token), user, Date.now() + SESSION)
      return token
    },
    signOut: (token) => db.prepare('DELETE FROM sessions WHERE token = ?').run(digest(token)),
    who: (token) => db.prepare('SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.until > ?').get(digest(token), Date.now()),
    progress: (id) => db.prepare('SELECT rev, state FROM users WHERE id = ?').get(id),
    /** Saves only on top of the revision that the browser knows. Otherwise the browser must merge first. */
    save: (id, rev, state) => db.prepare('UPDATE users SET rev = rev + 1, state = ?, saved_at = ? WHERE id = ? AND rev = ? RETURNING rev').get(state, Date.now(), id, rev)?.rev ?? null,
  }
}

class Refused extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export const createApi = (store, { origin, secure = true, now = Date.now }) => {
  const failures = new Map()
  /** Ten wrong passwords in 15 minutes, for each account and for each address. */
  const guard = (keys) => {
    for (const [k, f] of failures) if (f.until < now()) failures.delete(k)
    if (keys.some((k) => (failures.get(k)?.n ?? 0) >= 10)) throw new Refused(429, 'Too many attempts. Wait 15 minutes, then try again.')
  }
  const fail = (keys) => keys.forEach((k) => failures.set(k, { n: (failures.get(k)?.n ?? 0) + 1, until: failures.get(k)?.until ?? now() + 15 * 60_000 }))

  const body = async (req) => {
    if (!req.headers['content-type']?.startsWith('application/json')) throw new Refused(415, 'Send JSON.')
    const chunks = []
    let size = 0
    for await (const c of req) {
      size += c.length
      if (size > LIMIT) throw new Refused(413, 'The progress file is too large.')
      chunks.push(c)
    }
    try {
      const v = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      if (v && typeof v === 'object') return v
    } catch { /* the same answer as for a wrong type */ }
    throw new Refused(400, 'This request cannot be read.')
  }
  const cookie = (token, age) => `mathlab=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`
  const tokenOf = (req) => /(?:^|;\s*)mathlab=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1] ?? ''
  const text = (v, max) => (typeof v === 'string' && v.length <= max ? v : '')
  const signedIn = (user) => ({ status: 200, data: { username: user.name }, cookie: cookie(store.signIn(user.id), SESSION / 1000) })

  const routes = {
    'POST /api/session': async (req) => {
      const b = await body(req)
      const name = text(b.username, 40).trim(), password = text(b.password, 200)
      const keys = [`ip:${req.headers['x-real-ip'] ?? req.socket.remoteAddress}`, `user:${name.toLowerCase()}`]
      guard(keys)
      const user = await store.verify(name, password)
      if (!user) {
        fail(keys)
        throw new Refused(401, 'The username or the password is not right.')
      }
      keys.forEach((k) => failures.delete(k))
      return signedIn(user)
    },
    'DELETE /api/session': async (req) => {
      store.signOut(tokenOf(req))
      return { status: 200, data: {}, cookie: cookie('', 0) }
    },
    'POST /api/invite': async (req) => {
      const b = await body(req)
      const keys = [`invite:${req.headers['x-real-ip'] ?? req.socket.remoteAddress}`]
      guard(keys)
      const token = text(b.token, 100)
      const found = store.invited(token)
      if (!found) {
        fail(keys)
        throw new Refused(404, 'This link is not valid now. It works once, for 14 days. Ask for a new one.')
      }
      if (b.password === undefined) return { status: 200, data: { username: found.name } }
      const password = text(b.password, 200)
      if (password.length < 10) throw new Refused(400, 'Use at least 10 characters. Three or four words are a good password.')
      const user = await store.accept(token, password)
      if (!user) throw new Refused(404, 'This link was used a moment ago.')
      return signedIn(user)
    },
    'GET /api/progress': async (req) => {
      const user = need(req)
      const p = store.progress(user.id)
      return { status: 200, data: { username: user.name, rev: p.rev, state: p.state ? JSON.parse(p.state) : null } }
    },
    'PUT /api/progress': async (req) => {
      const user = need(req)
      const b = await body(req)
      if (!Number.isInteger(b.rev) || b.state?.version !== 1 || !Array.isArray(b.state.attempts)) throw new Refused(400, 'This is not a progress file.')
      const rev = store.save(user.id, b.rev, JSON.stringify(b.state))
      if (rev === null) throw new Refused(409, 'Another device saved first.')
      return { status: 200, data: { username: user.name, rev } }
    },
  }
  const need = (req) => {
    const user = store.who(tokenOf(req))
    if (!user) throw new Refused(401, 'You are not signed in.')
    return user
  }

  return createServer(async (req, res) => {
    const send = (status, data, set) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(set && { 'set-cookie': set }) })
      res.end(JSON.stringify(data))
    }
    try {
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && path === '/api/health') return send(200, { ok: true })
      const route = routes[`${req.method} ${path}`]
      if (!route) throw new Refused(404, 'This address does not exist.')
      if (req.method !== 'GET' && req.headers.origin !== origin) throw new Refused(403, 'This request came from another site.')
      const r = await route(req)
      send(r.status, r.data, r.cookie)
    } catch (e) {
      if (!(e instanceof Refused)) console.error(e)
      if (!res.headersSent) send(e instanceof Refused ? e.status : 500, { error: e instanceof Refused ? e.message : 'The server has a problem. Your progress stays in this browser.' })
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = process.env.MATHLAB_ORIGIN ?? 'https://mathlab.musel.dev'
  const store = openStore(process.env.MATHLAB_DATABASE ?? '/var/lib/mathlab/progress.sqlite')
  const [command = 'serve', name = ''] = process.argv.slice(2)
  const link = (token) => `Send this link to ${name}. It works once, for 14 days:\n${origin}/#/welcome/${token}`
  try {
    if (command === 'serve') {
      const port = Number(process.env.MATHLAB_PORT ?? 8421)
      const server = createApi(store, { origin, secure: origin.startsWith('https:') }).listen(port, '127.0.0.1', () => console.log(`Mathlab API on 127.0.0.1:${port}`))
      for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.close(() => { store.db.close(); process.exit(0) }))
    } else if (command === 'add') console.log(link(store.add(name)))
    else if (command === 'reset') console.log(link(store.reset(name)))
    else if (command === 'remove') { store.remove(name); console.log(`Removed ${name}.`) }
    else if (command === 'list') for (const u of store.list()) console.log(`${u.name}  ${u.active ? 'active' : 'waiting for a password'}  ${u.saved_at ? `saved ${new Date(u.saved_at).toISOString()}` : 'no progress yet'}`)
    else throw new Error('Commands: serve, add, reset, list, remove')
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
