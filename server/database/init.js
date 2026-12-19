import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { writeProduct } from '../src/products.js'
import { transaction } from '../src/transaction.js'
import { importLegacy } from './legacy.js'
import { seedDemoAccounts, seedOrders } from './seed.js'
import menu from './menu.json' with { type: 'json' }

const folder = join(homedir(), '.yumo')
const production = process.env.NODE_ENV === 'production'
const defaultFile = join(folder, production ? 'production.sqlite' : 'yumo.sqlite')

export async function openDatabase({
  filename = process.env.YUMO_DB || defaultFile,
  demo = !production && process.env.YUMO_DEMO !== 'false',
  legacy = filename === defaultFile && demo ? join(folder, 'auth.sqlite') : null,
} = {}) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(filename)
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;')
    db.function('casefold', { deterministic: true }, value => value.toLowerCase())
    const { user_version } = db.prepare('PRAGMA user_version').get()
    if (user_version > 1) throw new Error('Версия схемы SQLite новее поддерживаемой.')
    let imported = false
    if (user_version === 0) {
      transaction(db, () => {
        db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
        if (legacy && existsSync(legacy)) imported = importLegacy(db, legacy)
        if (!imported) {
          for (const { id, ...dish } of menu.data) writeProduct(db, id, { ...dish, is_active: true })
        }
      })
    }
    if (demo) {
      await seedDemoAccounts(db)
      if (!user_version && !imported) seedOrders(db)
    }
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

if (import.meta.main) {
  const db = await openDatabase()
  console.log('База YUMO готова')
  db.close()
}
