import { categories, validImage, toMoney } from '../../shared/orderRules.mjs'
import { validate } from './errors.js'

export const productColumns = `id, title, description, price_cents, image_url, is_active, category, weight,
  is_popular, is_new, alcoholic, signature`

export function productFromRow(row) {
  if (!row) return null
  return {
    id: row.id, title: row.title, description: row.description, price: row.price_cents / 100,
    image_url: row.image_url, is_active: Boolean(row.is_active),
    category: row.category, weight: row.weight,
    isPopular: Boolean(row.is_popular), isNew: Boolean(row.is_new),
    alcoholic: Boolean(row.alcoholic), signature: Boolean(row.signature),
  }
}

export function getProduct(db, id) {
  return productFromRow(db.prepare('SELECT * FROM products WHERE id = ? AND deleted = 0').get(id))
}

export function productFields(fields) {
  const { title, description, price, image_url, is_active, category = 'Горячее', weight = '' } = fields
  const errors = {}
  if (typeof title !== 'string' || !title.trim() || title.length > 80) errors.title = 'Введите название до 80 символов.'
  if (typeof description !== 'string' || !description.trim() || description.length > 600) {
    errors.description = 'Введите описание до 600 символов.'
  }
  if (!Number.isFinite(price) || price <= 0 || price > 1000000 || toMoney(price) !== price) {
    errors.price = 'Укажите цену от 0,01 до 1 000 000 ₽ с точностью до копеек.'
  }
  if (!validImage(image_url)) errors.image_url = 'Укажите имя файла или ссылку на изображение.'
  if (typeof is_active !== 'boolean') errors.is_active = 'Укажите доступность товара.'
  if (!categories.includes(category)) errors.category = 'Выберите категорию меню.'
  if (typeof weight !== 'string' || weight.length > 24) errors.weight = 'Укажите порцию до 24 символов.'
  for (const key of ['isNew', 'isPopular', 'alcoholic', 'signature']) {
    if (fields[key] !== undefined && typeof fields[key] !== 'boolean') errors[key] = 'Ожидается логическое значение.'
  }
  validate(errors)
  return {
    title: title.trim(), description: description.trim(), price, image_url, is_active, category, weight: weight.trim(),
    isPopular: fields.isPopular === true, isNew: fields.isNew === true,
    alcoholic: category === 'Напитки' && fields.alcoholic === true,
    signature: category === 'Напитки' && fields.signature === true,
  }
}

export function writeProduct(db, id, fields) {
  const dish = productFields(fields)
  db.prepare(`INSERT INTO products (${productColumns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description,
    price_cents=excluded.price_cents, image_url=excluded.image_url, is_active=excluded.is_active,
    category=excluded.category, weight=excluded.weight, is_popular=excluded.is_popular,
    is_new=excluded.is_new, alcoholic=excluded.alcoholic, signature=excluded.signature`)
    .run(id, dish.title, dish.description, Math.round(dish.price * 100), dish.image_url, Number(dish.is_active),
      dish.category, dish.weight, Number(dish.isPopular), Number(dish.isNew), Number(dish.alcoholic), Number(dish.signature))
  return { ...dish, id }
}
