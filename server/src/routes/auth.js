import { Router } from 'express'
import { normalizeCredentials, validateCredentials } from '../../../shared/authValidation.mjs'
import { createUser, readSession, requireRole, signIn } from '../auth.js'
import { validate } from '../errors.js'

export default function authRoutes(db) {
  const router = Router()
  router.post('/registration', async (req, res) => {
    const fields = normalizeCredentials(req.body)
    validate(validateCredentials(fields, true))
    const user = await createUser(db, fields)
    if (!user) validate({ email: 'Эта почта уже зарегистрирована' })
    res.status(201).json({ data: { user } })
  })

  router.post('/login', async (req, res) => {
    const fields = normalizeCredentials(req.body)
    validate(validateCredentials(fields, false))
    res.json({ data: await signIn(db, fields) })
  })

  router.get('/me', readSession, requireRole(), (req, res) => {
    res.json({ data: { user: req.user } })
  })

  router.post('/logout', readSession, requireRole(), (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(req.tokenHash)
    res.status(204).end()
  })
  return router
}
