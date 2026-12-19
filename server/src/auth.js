import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { ApiError, forbidden } from './errors.js'

const deriveKey = promisify(scrypt)
const digest = token => createHash('sha256').update(token).digest('hex')
const dummySalt = randomBytes(16).toString('hex')
const publicFields = 'id, name, email, phone, role'

export async function createUser(db, { name, email, phone, password }, role = 'client') {
  const salt = randomBytes(16).toString('hex')
  const hash = await deriveKey(password, salt, 64)
  return db.prepare(`
    INSERT INTO users (name, email, phone, role, salt, password_hash) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(email) DO NOTHING RETURNING ${publicFields}
  `).get(name, email, phone, role, salt, hash)
}

export async function signIn(db, { email, password }) {
  const account = db.prepare(`SELECT ${publicFields}, salt, password_hash FROM users WHERE email = ?`).get(email)
  const hash = await deriveKey(password, account?.salt ?? dummySalt, 64)
  if (!account || !timingSafeEqual(hash, account.password_hash)) throw new ApiError(401, 'Login failed')

  const token = randomBytes(32).toString('hex')
  const now = Date.now()
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(digest(token), account.id, now + 24 * 60 * 60 * 1000)
  const { id, name, phone, role } = account
  return { user: { id, name, email, phone, role }, token }
}

export function readSession(req, res, next) {
  const header = req.get('authorization')
  if (!header) return next()
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(header)?.[1]
  if (!token) throw new ApiError(403, 'Login failed')
  req.tokenHash = digest(token)
  req.user = req.app.locals.db.prepare(`
    SELECT ${publicFields} FROM users JOIN sessions ON users.id = sessions.user_id
    WHERE token_hash = ? AND expires_at > ?
  `).get(req.tokenHash, Date.now())
  if (!req.user) throw new ApiError(403, 'Login failed')
  next()
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) throw new ApiError(403, 'Login failed')
    if (role && req.user.role !== role) forbidden()
    next()
  }
}
