const apiUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  const timeout = AbortSignal.timeout(15000)
  let response
  try {
    response = await fetch(apiUrl + path, {
      method, headers, body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch {
    throw new Error('Нет связи с сервером. Проверьте подключение и повторите попытку.')
  }

  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const unauthenticated = response.status === 401 ||
      (response.status === 403 && result?.message === 'Login failed')
    let message = 'Не удалось выполнить запрос. Попробуйте ещё раз.'
    if (path === '/auth/login' && unauthenticated) message = 'Неверная почта или пароль'
    else if (unauthenticated) message = 'Сессия истекла. Войдите снова.'
    else if (response.status === 403) message = 'Недостаточно прав для этого действия.'
    else if (response.status === 404) message = 'Запись не найдена. Обновите список.'
    else if (response.status === 409 || response.status === 422) {
      const fields = result?.error?.errors
      message = fields ? Object.values(fields).flat().join(' ') : result?.error?.message || result?.message || message
    }
    const error = new Error(message)
    error.unauthenticated = unauthenticated
    error.fields = result?.error?.errors
    if (unauthenticated && token && token === sessionStorage.getItem('token')) {
      window.dispatchEvent(new Event('yumo:expired'))
    }
    throw error
  }
  if (!result) throw new Error('Сервер вернул неполный ответ. Попробуйте ещё раз.')
  return result
}

export function secured(path, options) {
  return request(path, { ...options, token: sessionStorage.getItem('token') })
}
