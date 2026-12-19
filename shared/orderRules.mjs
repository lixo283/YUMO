export const nextStatus = { assigned: 'in_progress', in_progress: 'delivered' }

export function canCancel(status, role) {
  return (role === 'admin' && ['new', 'assigned', 'in_progress'].includes(status))
    || (role === 'client' && ['new', 'assigned'].includes(status))
}

export const shippingFee = (subtotal) => subtotal > 0 && subtotal < 1200 ? 150 : 0
export const toMoney = (value) => Math.round(value * 100) / 100
export const categories = ['Горячее', 'Закуски', 'Десерты', 'Напитки']

export function validImage(value) {
  return typeof value === 'string' && value.length <= 2048 &&
    (/^[\w-]+\.(jpg|jpeg|webp|png)$/i.test(value) || /^https?:\/\/[^\s]+$/i.test(value) && URL.canParse(value))
}
