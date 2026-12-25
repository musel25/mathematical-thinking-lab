import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** The accounts server for the tests. It has its own database and port. */
export const API = { MATHLAB_ORIGIN: 'http://localhost:4319', MATHLAB_PORT: '8429', MATHLAB_DATABASE: join(tmpdir(), 'mathlab-e2e.sqlite') }

/** Runs an owner command and returns the text that it prints. */
export const owner = (...args: string[]) => execFileSync('node', ['server/api.mjs', ...args], { env: { ...process.env, ...API }, encoding: 'utf8' })
