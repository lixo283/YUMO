const apiUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

async function request(action, { body, token, signal } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  const timeout = AbortSignal.timeout(15000)
  try {
    response = await fetch(`${apiUrl}/auth/${action}`, {
      method: action === 'me' ? 'GET' : 'POST',
      headers,
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch {
    throw new Error('Нет связи с сервером. Проверьте подключение и повторите попытку.')
  }

  if (response.status === 204 && action === 'logout') return
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const unauthenticated = response.status === 401 ||
      (response.status === 403 && result?.message === 'Login failed')
    const invalidLogin = action === 'login' && unauthenticated
    const error = new Error(invalidLogin ? 'Неверная почта или пароль' : 'Не удалось выполнить запрос. Попробуйте ещё раз.')
    error.unauthenticated = unauthenticated
    if (response.status === 422) error.fields = result?.error?.errors
    throw error
  }
  if (!result?.data?.user || (action === 'login' && !result.data.token)) {
    throw new Error('Сервер вернул неполный ответ. Попробуйте ещё раз.')
  }
  return result.data
}

export const register = (fields, signal) => request('registration', { body: fields, signal })
export const login = (fields, signal) => request('login', { body: fields, signal })
export const getProfile = (token, signal) => request('me', { token, signal })
export const logout = (token) => request('logout', { token })
