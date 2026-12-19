import { useEffect, useRef, useState } from 'react'
import { formatPrice } from '../../services/menu'
import { themeStyle } from './themeStyle'
import { mountWheel } from './wheelMotion'
import styles from './DishShowcase.module.css'

export default function DishShowcase({ dishes, quantities, onAdd, children }) {
  const [index, setIndex] = useState(0)
  const track = useRef(null)
  const canvas = useRef(null)
  const backdrops = useRef(null)
  const dish = dishes[index]
  const [name, ...rest] = dish.title.split(' ')
  const subtitle = rest.join(' ')
  const quantity = quantities[dish.id] || 0

  useEffect(() => {
    return mountWheel({
      track: track.current,
      canvas: canvas.current,
      backdrops: backdrops.current,
      dishes,
      onSelect: setIndex,
    })
  }, [dishes])

  return (
    <div id="top" className={styles.track} data-rotating={dishes.length > 1} ref={track}>
      <div className={styles.stage}>
        {children}
        <div className={styles.backdrops} ref={backdrops} aria-hidden="true">
          {dishes.map(({ id }) => (
            <div className={styles.theme} key={id} style={themeStyle(id)} />
          ))}
        </div>
        <canvas aria-hidden="true" ref={canvas} className={styles.wheel} />

        <section className={styles.feature} aria-label="Витрина блюд" aria-keyshortcuts="ArrowLeft ArrowRight">
          <div aria-live="polite" aria-atomic="true" className={styles.details}>
            <h1 key={dish.id} className={styles.title} data-long={name.length > 7}>
              {name} <em data-long={subtitle.length > 10}>
                {subtitle}{dish.alcoholic && <sup className={styles.age}> 18+</sup>}
              </em>
            </h1>
            <p className={styles.meta}>
              {dish.weight && <>{dish.weight} <span>·</span></>} {formatPrice(dish.price)}
            </p>
          </div>
          {onAdd && <button
            className={styles.add}
            type="button"
            onClick={() => onAdd(dish)}
            aria-label={`Добавить в корзину — ${dish.title}. В корзине: ${quantity}`}
          >
            {quantity ? `В корзине · ${quantity}` : 'В корзину'}
          </button>}
        </section>

        <a className={styles.skip} href="#catalog">Ко всем блюдам</a>
      </div>
    </div>
  )
}
