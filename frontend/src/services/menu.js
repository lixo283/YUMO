import { request, secured } from './http'
import fallback from '../assets/images/mark-cream.svg'

const photos = import.meta.glob('../assets/images/dishes/*.jpg', {
  eager: true,
  import: 'default',
})

export const photoNames = Object.keys(photos).map(path => path.split('/').pop())

export function photoUrl(value) {
  return photos[`../assets/images/dishes/${value}`] ?? (/^https?:\/\/|^\/(?!\/)/i.test(value) ? value : fallback)
}

function withPhoto(dish) {
  return { ...dish, image: photoUrl(dish.image_url) }
}

async function listProducts(fetchPage, signal) {
  const products = []
  for (let page = 1; ; page++) {
    const { data, meta } = await fetchPage(`/products?limit=100&page=${page}`, { signal })
    if (!Array.isArray(data)) throw new Error('Не удалось получить меню.')
    products.push(...data.map(withPhoto))
    if (!data.length || !Number.isFinite(meta?.total) || products.length >= meta.total) return products
  }
}

export const getMenu = signal => listProducts(request, signal)
export const getInventory = signal => listProducts(secured, signal)
export const getDish = async (id, signal) => withPhoto(await request('/products/' + encodeURIComponent(id), { signal }))
export const saveDish = (id, body) => secured('/admin/products' + (id ? '/' + encodeURIComponent(id) : ''), {
  method: id ? 'PUT' : 'POST', body,
})
export const removeDish = id => secured('/admin/products/' + encodeURIComponent(id), { method: 'DELETE' })

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export const formatPrice = value => rubles.format(value)
