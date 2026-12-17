import test from 'node:test'
import assert from 'node:assert/strict'
import { getBackdropMix, getScrollStep } from '../src/components/DishShowcase/wheelMotion.js'

test('Фон плавно переходит с последнего блюда на первое в обе стороны', () => {
  const midpoint = { first: 10, second: 0, mix: 0.5 }
  assert.deepEqual(getBackdropMix(10.5, 11), midpoint)
  assert.deepEqual(getBackdropMix(-0.5, 11), midpoint)
  assert.deepEqual(getBackdropMix(11, 11), { first: 0, second: 1, mix: 0 })
  assert.equal(getBackdropMix(0.5, 1).mix, 0)
})

test('Обычная прокрутка ограничена первыми тремя блюдами и учитывает короткое меню', () => {
  assert.equal(getScrollStep(-50, 400, 11), 0)
  assert.equal(getScrollStep(200, 400, 11), 1)
  assert.equal(getScrollStep(400, 400, 11), 2)
  assert.equal(getScrollStep(900, 400, 11), 2)
  assert.equal(getScrollStep(400, 400, 2), 1)
  assert.equal(getScrollStep(400, 400, 1), 0)
  assert.equal(getScrollStep(400, 0, 11), 0)
})
