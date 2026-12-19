import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { startServer } from './helpers.js'
import { seedDemoAccounts } from '../database/seed.js'
import { demoAccounts } from '../database/demoAccounts.js'

const credentials = { email: 'test@example.com', password: 'Яя1' }
const client = { name: 'Влад', phone: '+7 900 000-00-00', ...credentials }

async function startApi(t, options) {
  const { db, url } = await startServer(t, options)
  const request = (action, { body, token } = {}) => fetch(`${url}auth/${action}`, {
    method: action === 'me' ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  })
  request.seed = () => seedDemoAccounts(db)
  return request
}

test('Учебные аккаунты входят с назначенной ролью, которая сохраняется при повторном запуске', async (t) => {
  const request = await startApi(t)
  await request.seed()
  const roles = {
    'admin_eda@eda.ru': 'admin',
    'courier_eda@eda.ru': 'courier',
    'alexey@eda.ru': 'client',
  }
  const sessions = []
  for (const { email, password } of demoAccounts) {
    const response = await request('login', { body: { email, password } })
    assert.equal(response.status, 200)
    const { user, token } = (await response.json()).data
    assert.equal(user.role, roles[email])
    assert.equal(user.email, email)
    sessions.push({ user, token })
  }
  assert.equal(new Set(sessions.map(({ user }) => user.role)).size, 3)
  await request.seed()
  for (const { user, token } of sessions) {
    const profile = await request('me', { token })
    assert.deepEqual((await profile.json()).data.user, user)
  }
})

test('Добавление учебных данных не меняет роль или пароль уже зарегистрированного клиента', async (t) => {
  const request = await startApi(t)
  const email = 'admin_eda@eda.ru'
  const registration = await request('registration', { body: { ...client, email } })
  assert.equal(registration.status, 201)
  await request.seed()
  const response = await request('login', { body: { ...credentials, email } })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).data.user.role, 'client')
})

test('Сервер проверяет все поля независимо от формы и возвращает ошибки по полям', async (t) => {
  const request = await startApi(t)
  for (const body of [{}, { name: 'влад', email: 'a@@b.ru', phone: '89000000000', password: 'abc' }]) {
    const response = await request('registration', { body })
    assert.equal(response.status, 422)
    const { error } = await response.json()
    assert.equal(error.code, 422)
    for (const field of Object.keys(client)) assert.ok(error.errors[field][0])
  }
  for (const password of ['Аа', 'аа1', 'АА1', 'Ааа']) {
    const response = await request('registration', { body: { ...client, password } })
    assert.equal(response.status, 422)
    assert.ok((await response.json()).error.errors.password[0])
  }
})

test('Регистрация создаёт только клиента и исключает повторную почту без учёта регистра', async (t) => {
  const request = await startApi(t)
  const response = await request('registration', { body: { ...client, role: 'admin' } })
  assert.equal(response.status, 201)
  const { user } = (await response.json()).data
  assert.deepEqual(user, { id: 1, name: client.name, phone: client.phone, email: client.email, role: 'client' })
  const duplicate = await request('registration', { body: { ...client, email: client.email.toUpperCase() } })
  assert.equal(duplicate.status, 422)
  assert.ok((await duplicate.json()).error.errors.email[0])
})

test('Одинаковая ошибка для неверного пароля и неизвестной почты', async (t) => {
  const request = await startApi(t)
  await request('registration', { body: client })
  const wrongPassword = await request('login', { body: { ...credentials, password: 'invalid' } })
  const wrongEmail = await request('login', { body: { ...credentials, email: 'other@example.com' } })
  assert.equal(wrongPassword.status, 401)
  assert.equal(wrongEmail.status, 401)
  assert.deepEqual(await wrongPassword.json(), await wrongEmail.json())
})

test('Профиль требует Bearer, выход отзывает только текущий токен и возвращает 204', async (t) => {
  const request = await startApi(t)
  await request('registration', { body: client })
  const login = await request('login', { body: credentials })
  assert.equal(login.status, 200)
  const { user, token } = (await login.json()).data
  assert.deepEqual(Object.keys(user).sort(), ['email', 'id', 'name', 'phone', 'role'])
  const secondLogin = await request('login', { body: credentials })
  const secondToken = (await secondLogin.json()).data.token
  assert.notEqual(token, secondToken)
  assert.equal((await request('me')).status, 403)
  const profile = await request('me', { token })
  assert.deepEqual((await profile.json()).data.user, user)
  const logout = await request('logout', { token })
  assert.equal(logout.status, 204)
  assert.equal(await logout.text(), '')
  assert.equal((await request('me', { token })).status, 403)
  assert.equal((await request('logout', { token })).status, 403)
  assert.equal((await request('me', { token: secondToken })).status, 200)
})

test('Аккаунт и активная сессия сохраняются при перезапуске локального API', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'yumo-'))
  const database = join(directory, 'auth.sqlite')
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  let token
  await t.test('Регистрация и вход', async (t) => {
    const request = await startApi(t, { filename: database })
    await request('registration', { body: client })
    const response = await request('login', { body: credentials })
    token = (await response.json()).data.token
  })
  await t.test('Восстановление сессии и повторный вход', async (t) => {
    const request = await startApi(t, { filename: database })
    assert.equal((await request('me', { token })).status, 200)
    assert.equal((await request('login', { body: credentials })).status, 200)
  })
})
