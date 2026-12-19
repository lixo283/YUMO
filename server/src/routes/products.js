import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { readSession, requireRole } from '../auth.js'
import { forbidden, missing, validate } from '../errors.js'
import { getProduct, productFromRow, writeProduct } from '../products.js'

export default function productRoutes(db) {
  const router = Router()
  const admin = requireRole('admin')

  router.get('/products', readSession, (req, res) => {
    const { q = '', page = '1', limit = '10', is_active } = req.query
    const manager = req.user?.role === 'admin'
    if (is_active !== undefined && !manager) forbidden()
    const errors = {}
    if (typeof q !== 'string') errors.q = 'Введите название товара.'
    for (const [key, value] of Object.entries({ page, limit })) {
      if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
        errors[key] = 'Укажите положительное целое число.'
      }
    }
    if (Number(limit) > 100) errors.limit = 'На странице может быть до 100 товаров.'
    if (is_active !== undefined && !['true', 'false', '1', '0'].includes(is_active)) {
      errors.is_active = 'Используйте true или false.'
    }
    validate(errors)

    const where = ['deleted = 0', 'instr(casefold(title), ?) > 0']
    const params = [q.trim().toLowerCase()]
    if (!manager || is_active !== undefined) {
      where.push('is_active = ?')
      params.push(!manager || is_active === 'true' || is_active === '1' ? 1 : 0)
    }
    const from = ' FROM products WHERE ' + where.join(' AND ')
    const { total } = db.prepare('SELECT count(*) AS total' + from).get(...params)
    const offset = (Number(page) - 1) * Number(limit)
    const rows = offset >= total ? [] : db.prepare('SELECT *' + from + ' ORDER BY rowid LIMIT ? OFFSET ?')
      .all(...params, Number(limit), offset)
    res.json({ data: rows.map(productFromRow), meta: { page: Number(page), limit: Number(limit), total } })
  })

  router.get('/products/:id', readSession, (req, res) => {
    const dish = getProduct(db, req.params.id)
    if (!dish || (!dish.is_active && req.user?.role !== 'admin')) missing()
    res.json(dish)
  })

  router.post('/admin/products', readSession, admin, (req, res) => {
    res.status(201).json(writeProduct(db, randomUUID(), req.body))
  })

  router.put('/admin/products/:id', readSession, admin, (req, res) => {
    const dish = getProduct(db, req.params.id)
    if (!dish) missing()
    res.json(writeProduct(db, dish.id, { ...dish, ...req.body }))
  })

  router.delete('/admin/products/:id', readSession, admin, (req, res) => {
    const result = db.prepare('UPDATE products SET deleted = 1, is_active = 0 WHERE id = ? AND deleted = 0').run(req.params.id)
    if (!result.changes) missing()
    res.status(204).end()
  })

  return router
}
