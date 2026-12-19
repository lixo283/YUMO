import { shippingFee } from '../../shared/orderRules.mjs'
import { forbidden, missing, validate } from './errors.js'
import { transaction } from './transaction.js'

const query = `
  SELECT o.*, u.name, u.phone, u.email, c.name courier_name, c.phone courier_phone,
    i.product_id, i.title, i.image_url, i.alcoholic, i.price_cents, i.quantity, i.line_total_cents
  FROM orders o
  JOIN users u ON u.id = o.user_id
  LEFT JOIN users c ON c.id = o.courier_id
  JOIN order_items i ON i.order_id = o.id`

export function listOrders(db, user, id) {
  const conditions = []
  const args = []
  if (user.role === 'client') {
    conditions.push('o.user_id = ?')
    args.push(user.id)
  } else if (user.role === 'courier') {
    conditions.push('o.courier_id = ?')
    args.push(user.id)
  } else if (user.role !== 'admin') forbidden()
  if (id !== undefined) {
    conditions.push('o.id = ?')
    args.push(id)
  }
  const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : ''
  const rows = db.prepare(query + where + ' ORDER BY o.id DESC, i.id').iterate(...args)
  const orders = []
  for (const row of rows) {
    if (orders.at(-1)?.id !== row.id) {
      orders.push({
        id: row.id, created_at: row.created_at, status: row.status,
        user_id: row.user_id, courier_id: row.courier_id,
        delivery_address: row.delivery_address, comment: row.comment, cancel_reason: row.cancel_reason,
        total: row.total_cents / 100, delivery_fee: row.delivery_fee_cents / 100,
        client: { name: row.name, phone: row.phone, ...(user.role === 'admin' && { email: row.email }) },
        courier: row.courier_id ? { name: row.courier_name, phone: row.courier_phone } : null,
        items: [],
      })
    }
    orders.at(-1).items.push({
      product_id: row.product_id, title: row.title, image_url: row.image_url, alcoholic: Boolean(row.alcoholic),
      quantity: row.quantity, price: row.price_cents / 100, line_total: row.line_total_cents / 100,
    })
  }
  return orders
}

export function getOrder(db, id) {
  if (!/^[1-9]\d*$/.test(id)) missing()
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
  if (!order) missing()
  return order
}

export function saveOrder(db, order, lines) {
  const result = db.prepare(`
    INSERT INTO orders (id, user_id, courier_id, delivery_address, comment, delivery_fee_cents,
      total_cents, status, cancel_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(order.id ?? null, order.user_id, order.courier_id ?? null, order.delivery_address, order.comment,
    order.delivery_fee_cents, order.total_cents, order.status ?? 'new', order.cancel_reason ?? null, order.created_at)
  const insert = db.prepare(`
    INSERT INTO order_items (order_id, product_id, title, image_url, alcoholic, price_cents, quantity)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  for (const line of lines) {
    insert.run(result.lastInsertRowid, line.product_id, line.title, line.image_url,
      Number(line.alcoholic), line.price_cents, line.quantity)
  }
  return result.lastInsertRowid
}

export function placeOrder(db, userId, { delivery_address, comment = '', items }, createdAt = new Date()) {
  const errors = {}
  if (typeof delivery_address !== 'string' || !delivery_address.trim() || delivery_address.length > 250) {
    errors.delivery_address = 'Укажите адрес до 250 символов.'
  }
  if (typeof comment !== 'string' || comment.length > 500) errors.comment = 'Комментарий должен быть не длиннее 500 символов.'
  if (!Array.isArray(items) || !items.length || items.length > 200) errors.items = 'Добавьте от 1 до 200 позиций.'
  validate(errors)

  return transaction(db, () => {
    const find = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1 AND deleted = 0')
    const lines = []
    const ids = new Set()
    let subtotal = 0
    for (const [index, item] of items.entries()) {
      const { product_id, quantity } = item ?? {}
      const key = `items.${index}`
      const validId = typeof product_id === 'string' || Number.isSafeInteger(product_id)
      const dish = validId && find.get(String(product_id))
      if (!dish) errors[key + '.product_id'] = 'Товар отсутствует или недоступен.'
      else if (ids.has(dish.id)) errors[key + '.product_id'] = 'Товар указан дважды.'
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        errors[key + '.quantity'] = 'Количество должно быть целым числом от 1 до 99.'
      }
      if (!dish || errors[key + '.quantity']) continue
      ids.add(dish.id)
      subtotal += dish.price_cents * quantity
      lines.push({ ...dish, product_id: dish.id, quantity })
    }
    validate(errors)
    const fee = shippingFee(subtotal / 100) * 100
    return saveOrder(db, {
      user_id: userId, delivery_address: delivery_address.trim(), comment: comment.trim(),
      delivery_fee_cents: fee, total_cents: subtotal + fee, created_at: createdAt.toISOString(),
    }, lines)
  })
}
