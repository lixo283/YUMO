const photos = import.meta.glob('../assets/images/dishes/*.jpg', {
  eager: true,
  import: 'default',
})

export async function getMenu(signal) {
  const response = await fetch(`${import.meta.env.BASE_URL}menu.json`, { signal })
  if (!response.ok) throw new Error(`Меню недоступно (HTTP ${response.status})`)

  const { data } = await response.json()
  return data.map((dish) => ({
    ...dish,
    image: photos[`../assets/images/dishes/${dish.image_url}`] ?? dish.image_url,
  }))
}

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})

export const formatPrice = (value) => rubles.format(value)
