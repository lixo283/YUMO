import { createUser } from '../src/auth.js'
import { placeOrder } from '../src/orders.js'
import { demoAccounts } from './demoAccounts.js'

export async function seedDemoAccounts(db) {
  for (const account of demoAccounts) {
    if (!db.prepare('SELECT 1 FROM users WHERE email = ?').get(account.email)) {
      await createUser(db, account, account.role)
    }
  }
}

export function seedOrders(db) {
  if (db.prepare('SELECT 1 FROM orders').get()) return
  const client = db.prepare("SELECT id FROM users WHERE email = 'alexey@eda.ru' AND role = 'client'").get()
  const courier = db.prepare("SELECT id FROM users WHERE email = 'courier_eda@eda.ru' AND role = 'courier'").get()
  if (!client || !courier) return
  const samples = [
    ['delivered', 'ул. Садовая, 12, кв. 8', 2880, 'chicken-gyoza', 'tom-yum'],
    ['cancelled', 'ул. Лесная, 5', 1440, 'pork-bao'],
    ['in_progress', 'ул. Покровка, 17, кв. 42', 32, 'salmon-nigiri', 'yuzu-tea'],
    ['assigned', 'ул. Маросейка, 9, офис 12', 19, 'shrimp-udon', 'matcha-ice-cream'],
    ['new', 'Чистопрудный бульвар, 14', 7, 'tonkotsu-ramen', 'pork-bao'],
    ['new', 'ул. Садовая, 12, кв. 8', 3, 'philadelphia-rolls', 'strawberry-matcha'],
  ]
  for (const [status, delivery_address, minutes, ...ids] of samples) {
    const id = placeOrder(db, client.id, {
      delivery_address, items: ids.map(product_id => ({ product_id, quantity: 1 })),
      comment: status === 'assigned' ? 'Вход со двора, позвоните за пять минут.' : '',
    }, new Date(Date.now() - minutes * 60000))
    db.prepare('UPDATE orders SET status=?, courier_id=?, cancel_reason=? WHERE id=?')
      .run(status, ['new', 'cancelled'].includes(status) ? null : courier.id,
        status === 'cancelled' ? 'По просьбе клиента' : null, id)
  }
}
