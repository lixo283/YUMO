import { cartSummary, shippingFee } from '../src/services/orderRules.js'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import menu from '../../server/database/menu.json' with { type: 'json' }

test('У каждой позиции меню уникальный идентификатор и есть фотография', () => {
  const ids = new Set(menu.data.map((dish) => dish.id))
  assert.equal(ids.size, menu.data.length)
  for (const dish of menu.data) {
    const photo = new URL(`../src/assets/images/dishes/${dish.image_url}`, import.meta.url)
    assert.ok(existsSync(photo), dish.title)
  }
})

test('В меню представлены все сочетания фильтров напитков', () => {
  const drinks = menu.data.filter((dish) => dish.category === 'Напитки')
  for (const alcoholic of [true, false]) {
    for (const signature of [true, false]) {
      assert.ok(drinks.some((drink) => drink.alcoholic === alcoholic && drink.signature === signature))
    }
  }
})

test('Корзина учитывает копейки, недоступные блюда и границу бесплатной доставки', () => {
  const dishes = [{ id: 'roll', price: 399.99 }, { id: 'tea', price: 150 }]
  const result = cartSummary(dishes, { roll: 3, removed: 1 })
  assert.equal(result.total, 1199.97)
  assert.deepEqual(result.missing, ['removed'])
  assert.deepEqual(result.items, [dishes[0]])
  assert.equal(shippingFee(result.total), 150)
  assert.equal(shippingFee(1200), 0)
  assert.equal(shippingFee(0), 0)
})
