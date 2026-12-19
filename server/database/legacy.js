import { DatabaseSync } from 'node:sqlite'
import { saveOrder } from '../src/orders.js'
import { writeProduct } from '../src/products.js'

export function importLegacy(db, filename) {
  const legacy = new DatabaseSync(filename, { readOnly: true })
  try {
    const tables = legacy.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name)
    for (const user of legacy.prepare('SELECT * FROM users').iterate()) {
      db.prepare('INSERT INTO users (id,name,email,phone,role,salt,password_hash) VALUES (?,?,?,?,?,?,?)')
        .run(user.id, user.name, user.email, user.phone, user.role, user.salt, user.password_hash)
    }
    for (const session of legacy.prepare('SELECT * FROM sessions WHERE expires_at > ?').iterate(Date.now())) {
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(session.token_hash, session.user_id, session.expires_at)
    }
    if (!tables.includes('products')) return false
    for (const row of legacy.prepare('SELECT * FROM products ORDER BY rowid').iterate()) {
      writeProduct(db, row.id, JSON.parse(row.details))
    }
    for (const row of legacy.prepare('SELECT * FROM orders ORDER BY id').iterate()) {
      const lines = JSON.parse(row.items).map(item => ({ ...item, price_cents: Math.round(item.price * 100) }))
      for (const line of lines) {
        db.prepare(`INSERT OR IGNORE INTO products
          (id,title,description,price_cents,image_url,is_active,category,deleted)
          VALUES (?,?,'',?,?,0,'',1)`).run(line.product_id, line.title, line.price_cents, line.image_url)
      }
      saveOrder(db, {
        ...row,
        total_cents: Math.round(row.total * 100),
        delivery_fee_cents: Math.round(row.delivery_fee * 100),
      }, lines)
    }
    return true
  } finally {
    legacy.close()
  }
}
