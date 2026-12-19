import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createUser, signIn } from '../src/auth.js'
import { openDatabase } from '../database/init.js'
import { startServer } from './helpers.js'

test('Чужому курьеру недоступны список и изменение чужих заказов, выход отзывает доступ', async t => {
  const { db, url } = await startServer(t, { demo: true })
  const fields = { name: 'Иван', email: 'ivan@example.org', phone: '+7 900 000-00-08', password: 'Pa1' }
  await createUser(db, fields, 'courier')
  const { token } = await signIn(db, fields)
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
  const response = await fetch(url + 'orders', { headers })
  assert.deepEqual(await response.json(), { data: [] })
  const { id } = db.prepare("SELECT id FROM orders WHERE status='assigned'").get()
  const changed = await fetch(url + `orders/${id}/status`, {
    headers, method: 'PATCH', body: JSON.stringify({ status: 'in_progress' }),
  })
  assert.equal(changed.status, 403)
  assert.deepEqual(await changed.json(), { message: 'Forbidden for you' })
  assert.equal((await fetch(url + 'auth/logout', { headers, method: 'POST' })).status, 204)
  assert.equal((await fetch(url + 'orders', { headers })).status, 403)
})

test('Повторная инициализация сохраняет каталог, историю и внешние ключи', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'yumo-db-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const options = { filename: join(directory, 'store.sqlite'), demo: true }
  const db = await openDatabase(options)
  const before = db.prepare('SELECT * FROM order_items ORDER BY id').all()
  assert.ok(before.length)
  db.prepare('UPDATE products SET deleted=1 WHERE id=?').run(before[0].product_id)
  db.close()
  const next = await openDatabase(options)
  t.after(() => next.close())
  assert.equal(next.prepare('SELECT deleted FROM products WHERE id=?').get(before[0].product_id).deleted, 1)
  assert.deepEqual(next.prepare('SELECT * FROM order_items ORDER BY id').all(), before)
  assert.deepEqual(next.prepare('PRAGMA foreign_key_check').all(), [])
})

test('Express отвечает JSON на некорректное тело запроса', async t => {
  const { url } = await startServer(t)
  for (const [body, type, status] of [['{', 'application/json', 400], ['[]', 'application/json', 400], ['hello', 'text/plain', 415]]) {
    const response = await fetch(url + 'auth/login', { body, method: 'POST', headers: { 'Content-Type': type } })
    assert.equal(response.status, status)
    assert.ok((await response.json()).message)
  }
})
