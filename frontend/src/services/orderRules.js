import { toMoney } from '../../../shared/orderRules.mjs'
export { canCancel, categories, nextStatus, shippingFee, toMoney, validImage } from '../../../shared/orderRules.mjs'

export const statusLabels = {
  new: 'Новый',
  assigned: 'Назначен',
  in_progress: 'В работе',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
}

export const roleNames = { admin: 'Администратор', courier: 'Курьер', client: 'Клиент' }

export function cartSummary(dishes, quantities) {
  const items = dishes.filter(({ id }) => quantities[id] > 0)
  const total = toMoney(items.reduce((sum, dish) => sum + quantities[dish.id] * dish.price, 0))
  const available = new Set(items.map(item => String(item.id)))
  const missing = Object.keys(quantities).filter(id => !available.has(id))
  return { items, total, missing }
}

export function orderDate(value) {
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    year: new Date(value).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
}
