import assert from 'node:assert/strict'
import test from 'node:test'
import { startServer } from './helpers.js'
import { seedDemoAccounts } from '../database/seed.js'
import { demoAccounts } from '../database/demoAccounts.js'

async function setup(t) {
  const { db, url } = await startServer(t)
  await seedDemoAccounts(db)

  const as = token => async (method, path, status, body) => {
    const response = await fetch(`${url}${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: JSON.stringify(body),
    })
    const payload = status === 204 ? null : await response.json()
    assert.equal(response.status, status, method + ' ' + path + ' ' + response.status)
    return payload
  }
  const guest = as()
  const sessions = { guest, as }
  for (const { role, email, password } of demoAccounts) {
    const { data } = await guest('POST', 'auth/login', 200, { email, password })
    sessions[role] = as(data.token)
  }
  return sessions
}

const order = {
  delivery_address: 'Садовая 12', comment: 'Позвонить',
  items: [{ product_id: 'tonkotsu-ramen', quantity: 1 }],
}

test('Корзина, назначение, принятие и завершение заказа ограничены ролями и статусами', async t => {
  const { guest, client, admin, courier } = await setup(t)
  await guest('GET', 'orders', 403)
  await client('GET', 'admin/couriers', 403)
  await admin('POST', 'orders', 403, order)
  await client('POST', 'orders', 422, { ...order, delivery_address: '  ' })
  for (const item of [null, { product_id: 'absent', quantity: 1 }, { product_id: 'pork-bao', quantity: -1 }]) {
    await client('POST', 'orders', 422, { ...order, items: [item] })
  }
  const placed = await client('POST', 'orders', 201, { ...order, total: 1 })
  assert.equal(placed.total, 840)
  assert.equal(placed.status, 'new')
  assert.equal((await courier('GET', 'orders', 200)).data.length, 0)
  const path = 'orders/' + placed.id
  await courier('PATCH', path + '/status', 403, { status: 'in_progress' })
  const { data: [person] } = await admin('GET', 'admin/couriers', 200)
  const assign = 'admin/' + path + '/assign'
  await client('POST', assign, 403, { courier_id: person.id })
  await admin('POST', assign, 422, { courier_id: 9999 })
  await admin('POST', assign, 200, { courier_id: person.id })
  await admin('POST', assign, 409, { courier_id: person.id })
  const mine = (await courier('GET', 'orders', 200)).data
  assert.equal(mine.length, 1)
  assert.equal(mine[0].status, 'assigned')
  await courier('PATCH', path + '/status', 409, { status: 'delivered' })
  await courier('PATCH', path + '/status', 200, { status: 'in_progress' })
  await client('POST', path + '/cancel', 409, {})
  await courier('PATCH', path + '/status', 200, { status: 'delivered' })
  await admin('PATCH', 'admin/' + path + '/status', 409, { status: 'cancelled', cancel_reason: 'поздно' })
  assert.equal((await client('GET', 'orders', 200)).data[0].status, 'delivered')
})

test('Управление меню, доступность и цены в истории после удаления', async t => {
  const { guest, client, admin } = await setup(t)
  const dish = { title: 'Онигири', price: 600, description: 'С лососем', is_active: true, image_url: 'salmon-nigiri.jpg' }
  await client('POST', 'admin/products', 403, dish)
  await admin('POST', 'admin/products', 422, { ...dish, price: 0 })
  const { id } = await admin('POST', 'admin/products', 201, dish)
  assert.equal((await guest('GET', 'products?q=Онигири&limit=1', 200)).meta.total, 1)
  const body = { ...order, items: [{ product_id: id, quantity: 2 }] }
  assert.equal((await client('POST', 'orders', 201, body)).total, 1200)
  await admin('PUT', 'admin/products/' + id, 200, { price: 300, is_active: false })
  await guest('GET', 'products/' + id, 404)
  await client('POST', 'orders', 422, body)
  await admin('DELETE', 'admin/products/' + id, 204)
  await admin('GET', 'products/' + id, 404)
  assert.equal((await client('GET', 'orders', 200)).data[0].items[0].price, 600)
})

test('Клиенты видят только свои заказы, отмена сохраняет причину', async t => {
  const { guest, client, admin, as } = await setup(t)
  const { id } = await client('POST', 'orders', 201, order)
  const fields = { name: 'Лена', email: 'lena@example.org', password: 'Pa1', phone: '+7 900 000-00-10' }
  await guest('POST', 'auth/registration', 201, fields)
  const { data } = await guest('POST', 'auth/login', 200, fields)
  const other = as(data.token)
  assert.deepEqual((await other('GET', 'orders', 200)).data, [])
  await other('POST', 'orders/' + id + '/cancel', 403, {})
  await admin('PATCH', 'admin/orders/' + id + '/status', 422, { status: 'cancelled' })
  const result = await admin('PATCH', 'admin/orders/' + id + '/status', 200, { status: 'cancelled', cancel_reason: 'Стоп-лист' })
  assert.equal(result.cancel_reason, 'Стоп-лист')
  const next = await client('POST', 'orders', 201, order)
  await client('POST', 'orders/' + next.id + '/cancel', 201, {})
  await client('POST', 'orders/' + next.id + '/cancel', 409, {})
})

test('Назначенный заказ можно отменить до начала работы, завершённый статус менять нельзя', async t => {
  const { client, admin, courier } = await setup(t)
  const { data: [person] } = await admin('GET', 'admin/couriers', 200)
  const { id } = await client('POST', 'orders', 201, order)
  await admin('POST', `admin/orders/${id}/assign`, 200, { courier_id: person.id })
  await client('POST', `orders/${id}/cancel`, 201, {})
  await courier('PATCH', `orders/${id}/status`, 409, { status: 'in_progress' })
  const next = await client('POST', 'orders', 201, order)
  const path = `admin/orders/${next.id}`
  await admin('PATCH', path + '/status', 409, { status: 'in_progress' })
  await admin('POST', path + '/assign', 200, { courier_id: person.id })
  await admin('PATCH', path + '/status', 200, { status: 'in_progress' })
  await admin('PATCH', path + '/status', 200, { status: 'delivered' })
  await admin('PATCH', path + '/status', 409, { status: 'in_progress' })
})

test('Форматы ошибок совпадают с ТЗ для гостя, другой роли, пропавшего ресурса и неверных полей', async t => {
  const { guest, client, admin } = await setup(t)
  assert.deepEqual(await guest('GET', 'orders', 403), { message: 'Login failed' })
  assert.deepEqual(await client('GET', 'admin/couriers', 403), { message: 'Forbidden for you' })
  const missing = { message: 'Not found', code: 404 }
  assert.deepEqual(await guest('GET', 'products/absent', 404), missing)
  assert.deepEqual(await admin('DELETE', 'admin/products/absent', 404), missing)
  assert.deepEqual(await guest('GET', 'not-an-endpoint', 404), missing)
  assert.deepEqual(await client('POST', 'orders/987/cancel', 404, {}), missing)

  const invalid = await admin('POST', 'admin/products', 422, {})
  const { code, message, errors } = invalid.error
  assert.equal(code, 422)
  assert.equal(message, 'Validation error')
  assert.deepEqual(Object.keys(errors).sort(), ['description', 'image_url', 'is_active', 'price', 'title'])
  for (const reasons of Object.values(errors)) assert.ok(Array.isArray(reasons) && reasons[0])
})

test('Поиск q, страницы и видимость скрытых товаров в зависимости от роли', async t => {
  const { guest, admin, client } = await setup(t)
  const first = await guest('GET', 'products?q=КРЕВЕТКАМИ&page=1&limit=1', 200)
  assert.deepEqual(first.meta, { total: 1, page: 1, limit: 1 })
  assert.equal(first.data[0].id, 'shrimp-udon')
  const beyond = await guest('GET', 'products?q=креветками&page=2&limit=1', 200)
  assert.deepEqual(beyond.data, [])
  assert.equal(beyond.meta.total, 1)
  await guest('GET', 'products?page=0&limit=-1', 422)
  await client('GET', 'products?is_active=false', 403)
  await guest('GET', 'products?is_active=true', 403)
  await admin('PUT', 'admin/products/shrimp-udon', 200, { is_active: false })
  assert.equal((await guest('GET', 'products?q=креветками', 200)).meta.total, 0)
  assert.equal((await admin('GET', 'products?is_active=false', 200)).data[0].id, 'shrimp-udon')
  await client('GET', 'products/shrimp-udon', 404)
})

test('Создание заказа атомарно, неверная вторая позиция не создаёт заказ', async t => {
  const { client } = await setup(t)
  const items = [...order.items, { product_id: 'pork-bao', quantity: 0.5 }]
  const result = await client('POST', 'orders', 422, { ...order, items })
  assert.ok(result.error.errors['items.1.quantity'][0])
  assert.deepEqual((await client('GET', 'orders', 200)).data, [])
})
