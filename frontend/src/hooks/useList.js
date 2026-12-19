import { useEffect, useReducer, useState } from 'react'

export default function useList(load, live = false) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [version, refresh] = useReducer(value => value + 1, 0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let pending = false

    async function sync() {
      if (pending) return
      pending = true
      try {
        const result = await load(signal)
        if (!Array.isArray(result)) throw new Error('Не удалось получить список.')
        if (!signal.aborted) {
          setItems(result)
          setError('')
        }
      } catch (error) {
        if (!signal.aborted) setError(error.message)
      } finally {
        pending = false
      }
    }

    sync()
    const timer = live && setInterval(() => {
      if (!document.hidden) sync()
    }, 15000)
    if (live) window.addEventListener('focus', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', sync)
      controller.abort()
    }
  }, [load, live, version])

  return { items, error, refresh }
}
