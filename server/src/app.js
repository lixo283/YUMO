import cors from 'cors'
import express from 'express'
import { ApiError, handleError, missing } from './errors.js'
import authRoutes from './routes/auth.js'
import orderRoutes from './routes/orders.js'
import productRoutes from './routes/products.js'

export function createApp(db) {
  const app = express()
  app.locals.db = db
  app.disable('x-powered-by')
  const origins = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173,http://localhost:4173'
  app.use(cors({ origin: origins.split(',').map(origin => origin.trim()) }))
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.is('*/*') && !req.is('application/json')) throw new ApiError(415, 'Expected application/json')
    next()
  })
  app.use(express.json({ limit: '32kb' }))
  app.use((req, res, next) => {
    if (Array.isArray(req.body)) throw new ApiError(400, 'Expected JSON object')
    req.body ??= {}
    next()
  })
  app.use('/api/auth', authRoutes(db))
  app.use('/api', productRoutes(db))
  app.use('/api', orderRoutes(db))
  app.use(missing)
  app.use(handleError)
  return app
}
