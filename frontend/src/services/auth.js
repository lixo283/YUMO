import { request } from './http'

async function authenticate(action, options) {
  const result = await request('/auth/' + action, { method: action === 'me' ? 'GET' : 'POST', ...options })
  if (!result?.data?.user || (action === 'login' && !result.data.token)) {
    throw new Error('Сервер вернул неполный ответ. Попробуйте ещё раз.')
  }
  return result.data
}

export const register = (fields, signal) => authenticate('registration', { body: fields, signal })
export const login = (fields, signal) => authenticate('login', { body: fields, signal })
export const getProfile = (token, signal) => authenticate('me', { token, signal })
export const logout = (token) => request('/auth/logout', { method: 'POST', token })
