import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import menu from '../public/menu.json' with { type: 'json' }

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
