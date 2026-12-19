import test from 'node:test'
import assert from 'node:assert/strict'
import menu from '../../server/database/menu.json' with { type: 'json' }
import { getBackdropMix, getScrollStep } from '../src/components/DishShowcase/wheelMotion.js'

const count = menu.data.length

test('Фон плавно переходит с последнего блюда на первое в обе стороны', () => {
  const midpoint = { first: count - 1, second: 0, mix: 0.5 }
  assert.deepEqual(getBackdropMix(count - 0.5, count), midpoint)
  assert.deepEqual(getBackdropMix(-0.5, count), midpoint)
  assert.deepEqual(getBackdropMix(count, count), { first: 0, second: 1, mix: 0 })
  assert.equal(getBackdropMix(0.5, 1).mix, 0)
})

test('Обычная прокрутка ограничена первыми тремя блюдами и учитывает короткое меню', () => {
  assert.equal(getScrollStep(-50, 400, count), 0)
  assert.equal(getScrollStep(200, 400, count), 1)
  assert.equal(getScrollStep(400, 400, count), 2)
  assert.equal(getScrollStep(900, 400, count), 2)
  assert.equal(getScrollStep(400, 400, 2), 1)
  assert.equal(getScrollStep(400, 400, 1), 0)
  assert.equal(getScrollStep(400, 0, count), 0)
})
