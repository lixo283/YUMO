import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import { normalizeCredentials, validateCredentials } from '../src/services/authValidation.js'
import { demoAccounts } from './demoAccounts.js'

const deriveKey = promisify(scrypt)
const digest = (token) => createHash('sha256').update(token).digest('hex')
const publicFields = 'id, name, email, phone, role'

async function readCredentials(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return null
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    body += chunk
    if (body.length > 16384) return null
  }
  try {
    const fields = JSON.parse(body)
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return null
    return normalizeCredentials(fields)
  } catch {
    return null
  }
}

export function createAuthApi(filename = join(homedir(), '.yumo', 'auth.sqlite')) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(filename)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'client',
      salt TEXT NOT NULL,
      password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at INTEGER NOT NULL
    );
  `)

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, phone, role, salt, password_hash) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING RETURNING ${publicFields}
  `)
  const findUser = db.prepare(`SELECT ${publicFields}, salt, password_hash FROM users WHERE email = ?`)
  const findSession = db.prepare(`
    SELECT ${publicFields} FROM users JOIN sessions ON users.id = sessions.user_id
    WHERE token_hash = ? AND expires_at > ?
  `)
  const dummySalt = randomBytes(16).toString('hex')

  async function createUser({ name, email, phone, password }, role) {
    const salt = randomBytes(16).toString('hex')
    const hash = await deriveKey(password, salt, 64)
    return insertUser.get(name, email, phone, role, salt, hash)
  }

  async function seedDemoAccounts() {
    for (const account of demoAccounts) {
      if (!findUser.get(account.email)) await createUser(account, account.role)
    }
  }

  async function handle(req, res, next) {
    const path = req.url.split('?')[0]
    if (!path.startsWith('/api/auth/')) return next()
    res.setHeader('Cache-Control', 'no-store')
    function send(status, body) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(body))
    }
    function invalid(fields) {
      const errors = Object.fromEntries(Object.entries(fields).map(([field, message]) => [field, [message]]))
      send(422, { error: { code: 422, message: 'Validation error', errors } })
    }

    try {
      const endpoint = req.method + ' ' + path
      if (endpoint === 'GET /api/auth/me' || endpoint === 'POST /api/auth/logout') {
        const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.headers.authorization)?.[1]
        const user = token && findSession.get(digest(token), Date.now())
        if (!user) return send(403, { message: 'Login failed' })
        if (req.method === 'GET') return send(200, { data: { user } })
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token))
        res.writeHead(204)
        return res.end()
      }

      const registering = endpoint === 'POST /api/auth/registration'
      if (!registering && endpoint !== 'POST /api/auth/login') {
        return send(404, { message: 'Not found', code: 404 })
      }

      const credentials = await readCredentials(req)
      if (!credentials) return send(400, { message: 'Invalid JSON' })
      const errors = validateCredentials(credentials, registering)
      if (Object.keys(errors).length) return invalid(errors)

      if (registering) {
        const user = await createUser(credentials, 'client')
        if (!user) return invalid({ email: 'Эта почта уже зарегистрирована' })
        return send(201, { data: { user } })
      }

      const { email, password } = credentials
      const account = findUser.get(email)
      const hash = await deriveKey(password, account?.salt ?? dummySalt, 64)
      if (!account || !timingSafeEqual(hash, account.password_hash)) {
        return send(401, { message: 'Login failed' })
      }

      const token = randomBytes(32).toString('hex')
      const now = Date.now()
      db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
      db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
        .run(digest(token), account.id, now + 24 * 60 * 60 * 1000)
      const user = findSession.get(digest(token), now)
      return send(200, { data: { user, token } })
    } catch {
      send(500, { message: 'Internal server error' })
    }
  }

  return { handle, seedDemoAccounts, close: () => db.close() }
}
