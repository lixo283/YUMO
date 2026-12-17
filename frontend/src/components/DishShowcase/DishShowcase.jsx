import { useEffect, useRef, useState } from 'react'
import { formatPrice } from '../../services/menu'
import { mountWheel } from './wheelMotion'
import styles from './DishShowcase.module.css'

const themes = {
  'tonkotsu-ramen': [0, '#b87820'],
  'yuzu-tea': [1, '#e1ae21'],
  'pork-bao': [2, '#c58a63'],
  'chicken-yakitori': [3, '#d04915'],
  'tuna-tataki': [4, '#177ea9'],
  'matcha-ice-cream': [5, '#87b031'],
  'shrimp-udon': [6, '#d96636'],
  'teriyaki-salmon': [7, '#098889'],
  'mango-sticky-rice': [8, '#e7941e'],
  'chicken-gyoza': [9, '#b89b44'],
  'salmon-nigiri': [10, '#c35945'],
}

function themeStyle(id) {
  const [cell, glow] = themes[id] ?? [11, '#48786c']
  return {
    '--glow': glow,
    '--position': `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 100 / 3}%`,
  }
}

const twoDigits = (number) => String(number).padStart(2, '0')

export default function DishShowcase({ dishes, quantities, onAdd, children }) {
  const [index, setIndex] = useState(0)
  const track = useRef(null)
  const canvas = useRef(null)
  const backdrops = useRef(null)
  const wheel = useRef(null)
  const dish = dishes[index]
  const [name, ...rest] = dish.title.split(' ')
  const quantity = quantities[dish.id] || 0

  useEffect(() => {
    wheel.current = mountWheel({
      track: track.current,
      canvas: canvas.current,
      backdrops: backdrops.current,
      dishes,
      onSelect: setIndex,
    })
    return () => wheel.current.destroy()
  }, [dishes])

  return (
    <div id="top" className={styles.track} ref={track}>
      <div className={styles.stage}>
        {children}
        <div className={styles.backdrops} ref={backdrops} aria-hidden="true">
          {dishes.map(({ id }) => (
            <div className={styles.theme} key={id} style={themeStyle(id)} />
          ))}
        </div>
        <canvas aria-hidden="true" ref={canvas} className={styles.wheel} />

        <section className={styles.feature} aria-label="Витрина блюд">
          <div aria-live="polite" aria-atomic="true" className={styles.details}>
            <h1 key={dish.id} className={styles.title} data-long={name.length > 7}>
              {name} <em>{rest.join(' ')}</em>
            </h1>
            <p className={styles.meta}>{dish.weight} <span>·</span> {formatPrice(dish.price)}</p>
          </div>
          <button
            className={styles.add}
            type="button"
            onClick={() => onAdd(dish)}
            aria-label={`Добавить в корзину — ${dish.title}. В корзине: ${quantity}`}
          >
            {quantity ? `В корзине · ${quantity}` : 'В корзину'}
          </button>
        </section>

        <div className={styles.bottom}>
          <a className={styles.skip} href="#catalog">Ко всем блюдам</a>
          {dishes.length > 1 && (
            <div className={styles.controls}>
              <button type="button" aria-label="Предыдущее блюдо" onClick={() => wheel.current.step(-1)} />
              <span>{twoDigits(index + 1)}</span>
              <span className={styles.line} />
              <span>{twoDigits(dishes.length)}</span>
              <button type="button" aria-label="Следующее блюдо" onClick={() => wheel.current.step(1)} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
