import { useEffect, useReducer } from 'react'

function change(quantities, { type, id, quantity }) {
  if (type === 'clear') return {}
  const count = type === 'add' ? (quantities[id] ?? 0) + 1 : quantity
  const next = { ...quantities }
  if (count > 0) next[id] = Math.min(count, 99)
  else delete next[id]
  return next
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem('cart') || '{}')
    return Object.fromEntries(Object.entries(saved).filter(([, n]) => Number.isInteger(n) && n > 0 && n <= 99))
  } catch {
    return {}
  }
}

export default function useCart() {
  const [quantities, dispatch] = useReducer(change, null, restore)
  useEffect(() => {
    sessionStorage.setItem('cart', JSON.stringify(quantities))
  }, [quantities])
  useEffect(() => {
    const clear = () => dispatch({ type: 'clear' })
    window.addEventListener('yumo:logout', clear)
    window.addEventListener('yumo:expired', clear)
    return () => {
      window.removeEventListener('yumo:logout', clear)
      window.removeEventListener('yumo:expired', clear)
    }
  }, [])

  return {
    quantities,
    count: Object.values(quantities).reduce((sum, n) => sum + n, 0),
    add: ({ id }) => dispatch({ type: 'add', id }),
    setQuantity: (id, quantity) => dispatch({ type: 'set', id, quantity }),
    clear: () => dispatch({ type: 'clear' }),
  }
}
