import { Router } from 'express'
import { canCancel, nextStatus } from '../../../shared/orderRules.mjs'
import { readSession, requireRole } from '../auth.js'
import { conflict, forbidden, validate } from '../errors.js'
import { getOrder, listOrders, placeOrder } from '../orders.js'
import { transaction } from '../transaction.js'

export default function orderRoutes(db) {
  const router = Router()
  const admin = requireRole('admin')
  const client = requireRole('client')

  router.get('/orders', readSession, requireRole(), (req, res) => {
    res.json({ data: listOrders(db, req.user) })
  })

  router.post('/orders', readSession, client, (req, res) => {
    const id = placeOrder(db, req.user.id, req.body)
    res.status(201).json(listOrders(db, req.user, id)[0])
  })

  router.get('/admin/couriers', readSession, admin, (req, res) => {
    const couriers = db.prepare("SELECT id, name, email FROM users WHERE role = 'courier' ORDER BY name").all()
    res.json({ data: couriers })
  })

  function changeOrder(change, code = 200) {
    return (req, res) => {
      const result = transaction(db, () => {
        const order = getOrder(db, req.params.id)
        change(order, req.user, req.body)
        return listOrders(db, req.user, order.id)[0]
      })
      res.status(code).json(result)
    }
  }

  router.post('/orders/:id/cancel', readSession, client, changeOrder((order, user) => {
    if (order.user_id !== user.id) forbidden()
    if (!canCancel(order.status, user.role)) conflict()
    db.prepare("UPDATE orders SET status='cancelled', cancel_reason='Отменён клиентом' WHERE id=?").run(order.id)
  }, 201))

  router.post('/admin/orders/:id/assign', readSession, admin, changeOrder((order, user, body) => {
    if (order.status !== 'new' || order.courier_id !== null) conflict()
    const { courier_id } = body
    if (!Number.isSafeInteger(courier_id) || !db.prepare("SELECT 1 FROM users WHERE role='courier' AND id=?").get(courier_id)) {
      validate({ courier_id: 'Выберите курьера из списка.' })
    }
    db.prepare("UPDATE orders SET status='assigned', courier_id=? WHERE id=?").run(courier_id, order.id)
  }))

  const setStatus = changeOrder((order, user, { status, cancel_reason }) => {
    if (user.role === 'courier' && order.courier_id !== user.id) forbidden()
    const cancelling = user.role === 'admin' && status === 'cancelled'
    if (!['in_progress', 'delivered', 'cancelled'].includes(status)) validate({ status: 'Укажите статус заказа.' })
    if (cancelling) {
      if (!canCancel(order.status, user.role)) conflict()
      if (typeof cancel_reason !== 'string' || !cancel_reason.trim() || cancel_reason.length > 300) {
        validate({ cancel_reason: 'Укажите причину отмены до 300 символов.' })
      }
    } else if (nextStatus[order.status] !== status) conflict()
    db.prepare('UPDATE orders SET status=?, cancel_reason=? WHERE id=?')
      .run(status, cancelling ? cancel_reason.trim() : null, order.id)
  })

  router.patch('/admin/orders/:id/status', readSession, admin, setStatus)
  router.patch('/orders/:id/status', readSession, requireRole('courier'), setStatus)
  return router
}
