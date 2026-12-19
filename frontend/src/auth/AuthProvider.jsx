import { useEffect, useState } from 'react'
import * as auth from '../services/auth'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(() => Boolean(sessionStorage.getItem('token')))
  const [attempt, setAttempt] = useState(0)
  const [sessionError, setSessionError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    function expire() {
      sessionStorage.removeItem('token')
      setUser(null)
    }
    window.addEventListener('yumo:expired', expire)
    return () => window.removeEventListener('yumo:expired', expire)
  }, [])

  useEffect(() => {
    const token = sessionStorage.getItem('token')
    if (!token) return
    const controller = new AbortController()
    const { signal } = controller
    auth.getProfile(token, signal)
      .then(({ user }) => {
        if (!signal.aborted) setUser(user)
      })
      .catch((error) => {
        if (signal.aborted) return
        if (error.unauthenticated) sessionStorage.removeItem('token')
        else setSessionError('Не удалось проверить сессию.')
      })
      .finally(() => {
        if (!signal.aborted) setChecking(false)
      })
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setSessionError('')
    setChecking(true)
    setAttempt((value) => value + 1)
  }

  async function signIn(fields, signal) {
    const { token, user } = await auth.login(fields, signal)
    signal.throwIfAborted()
    sessionStorage.setItem('token', token)
    setUser(user)
  }

  async function signOut() {
    setLoggingOut(true)
    setSessionError('')
    try {
      await auth.logout(sessionStorage.getItem('token'))
    } catch (error) {
      if (!error.unauthenticated) {
        setSessionError('Не удалось выйти. Попробуйте ещё раз.')
        return false
      }
    } finally {
      setLoggingOut(false)
    }
    sessionStorage.removeItem('token')
    window.dispatchEvent(new Event('yumo:logout'))
    setUser(null)
    return true
  }

  return (
    <AuthContext.Provider value={{ user, signIn, signOut, checking, retry, loggingOut, sessionError }}>
      {children}
    </AuthContext.Provider>
  )
}
