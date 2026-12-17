import { useState } from 'react'
import { formatPrice } from '../../services/menu'
import styles from './Catalog.module.css'

export default function Catalog({ dishes, quantities, onAdd }) {
  const [category, setCategory] = useState('Все')
  const [search, setSearch] = useState('')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')

  const categories = ['Все', ...new Set(dishes.map((dish) => dish.category))]
  const query = search.trim().toLowerCase()
  const results = dishes.filter((dish) =>
    (category === 'Все' || dish.category === category)
    && dish.title.toLowerCase().includes(query)
    && dish.price >= Number(min)
    && (!max || dish.price <= Number(max))
  )

  function clearFilters() {
    setCategory('Все')
    setSearch('')
    setMin('')
    setMax('')
  }

  return (
    <section className={styles.catalog} aria-labelledby="menu-title">
      <h2 id="menu-title">Наше <em>меню</em></h2>
      <div className={styles.filters}>
        <div className={styles.categories} role="group" aria-label="Категории блюд">
          {categories.map((name) => (
            <button key={name} type="button" aria-pressed={name === category} onClick={() => setCategory(name)}>
              {name}
            </button>
          ))}
        </div>
        <label className={styles.search}>
          <input type="search" aria-label="Найти блюдо" placeholder="Найти блюдо"
            value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <div className={styles.prices} role="group" aria-label="Цена">
          <input type="number" min="0" placeholder="От ₽" aria-label="Цена от"
            value={min} onChange={(event) => setMin(event.target.value)} />
          <input type="number" min="0" placeholder="До ₽" aria-label="Цена до"
            value={max} onChange={(event) => setMax(event.target.value)} />
        </div>
      </div>
      <div className={styles.grid}>
        {results.map((dish) => (
          <article className={styles.card} key={dish.id}>
            <img src={dish.image} loading="lazy" width="354" height="354" alt={dish.title} />
            <h3>{dish.title}</h3>
            <p>{dish.description}</p>
            <div className={styles.actions}>
              <strong>{formatPrice(dish.price)}</strong>
              <span>{dish.weight}</span>
              <button type="button" onClick={() => onAdd(dish)}
                aria-label={`Добавить в корзину — ${dish.title}. В корзине: ${quantities[dish.id] || 0}`}>
                {quantities[dish.id] || ''}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <div className={styles.empty}>
          <p role="status">Таких блюд не нашлось</p>
          <button type="button" onClick={clearFilters}>Сбросить фильтры</button>
        </div>
      )}
    </section>
  )
}
