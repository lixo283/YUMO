import { useEffect, useState } from 'react'
import { Dialog, Feedback } from '../Workspace/Workspace'
import s from '../Workspace/Workspace.module.css'
import { formatPrice, getDish } from '../../services/menu'
import styles from './Catalog.module.css'

function matchesCategory(dish, category) {
  if (category === 'Популярное') return dish.isPopular
  if (category === 'Новинки') return dish.isNew
  return category === 'Все' || dish.category === category
}

function DrinkFilter({ label, positive, negative, value, onChange }) {
  return (
    <div role="group" aria-label={label}>
      <button type="button" aria-pressed={value === false} onClick={() => onChange(value === false ? null : false)}>
        {negative}
      </button>
      <button type="button" aria-pressed={value === true} onClick={() => onChange(value === true ? null : true)}>
        {positive}
      </button>
    </div>
  )
}

function DishDetails({ dish, onClose, onAdd }) {
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getDish(dish.id, controller.signal).then(result => {
      if (!controller.signal.aborted) setDetail(result)
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [dish.id, attempt])

  return (
    <Dialog title={dish.title + (dish.alcoholic ? ' 18+' : '')} onClose={onClose}>
      {!detail ? <Feedback error={error} refresh={() => { setError(''); setAttempt(attempt + 1) }} /> : (
        <div className={s.form}>
          <img className={styles.detailImage} src={detail.image} alt={detail.title} />
          <p>{detail.description}</p>
          <div className={s.row}>
            <strong>{formatPrice(detail.price)} · {detail.weight || detail.category}</strong>
            {onAdd && <button className={s.primary} type="button" onClick={() => { onAdd(detail); onClose() }}>В корзину</button>}
          </div>
        </div>
      )}
    </Dialog>
  )
}

export default function Catalog({ dishes, quantities, onAdd }) {
  const [category, setCategory] = useState('Все')
  const [alcoholic, setAlcoholic] = useState(null)
  const [signature, setSignature] = useState(null)
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')

  const categories = ['Все', 'Популярное', 'Новинки', ...new Set(dishes.map((dish) => dish.category))]
  const query = search.trim().toLowerCase()
  const results = dishes.filter((dish) =>
    matchesCategory(dish, category)
    && (alcoholic === null || dish.alcoholic === alcoholic)
    && (signature === null || dish.signature === signature)
    && dish.title.toLowerCase().includes(query)
    && dish.price >= Number(min)
    && (!max || dish.price <= Number(max))
  )

  const pageSize = 12
  const pages = Math.ceil(results.length / pageSize)
  const currentPage = Math.min(page, pages || 1)

  function chooseCategory(name) {
    setPage(1)
    setCategory(name)
    setAlcoholic(null)
    setSignature(null)
  }

  function clearFilters() {
    chooseCategory('Все')
    setSearch('')
    setMin('')
    setMax('')
  }

  return (
    <>
      <section className={styles.catalog} aria-labelledby="menu-title">
        <h2 id="menu-title">Наше <em>меню</em></h2>
        <div className={styles.filters} onChange={() => setPage(1)}>
          <div className={styles.categories} role="group" aria-label="Категории блюд">
            {categories.map((name) => (
              <button key={name} type="button" aria-pressed={name === category} onClick={() => chooseCategory(name)}>
                {name}
              </button>
            ))}
          </div>
          <label className={styles.search}>
            <input id="catalog-search" type="search" aria-label="Найти блюдо" placeholder="Найти блюдо"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <div className={styles.prices} role="group" aria-label="Цена">
            <input type="number" min="0" placeholder="От ₽" aria-label="Цена от"
              value={min} onChange={(event) => setMin(event.target.value)} />
            <input type="number" min="0" placeholder="До ₽" aria-label="Цена до"
              value={max} onChange={(event) => setMax(event.target.value)} />
          </div>
          {category === 'Напитки' && (
            <div className={styles.drinks}>
              <DrinkFilter label="Алкоголь" negative="Без алкоголя" positive="С алкоголем"
                value={alcoholic} onChange={setAlcoholic} />
              <DrinkFilter label="Рецептура" negative="Классика" positive="Авторские"
                value={signature} onChange={setSignature} />
            </div>
          )}
        </div>
        <div className={styles.grid}>
          {results.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((dish) => (
            <article className={styles.card} key={dish.id}>
              <button type="button" className={styles.view} aria-label={`Подробнее — ${dish.title}`} onClick={() => setSelected(dish)}>
                <img src={dish.image} loading="lazy" width="354" height="354" alt={dish.title} />
              </button>
              <h3>{dish.title}{dish.alcoholic && <sup className={styles.age}> 18+</sup>}</h3>
              <p>{dish.description}</p>
              <div className={styles.actions}>
                <strong>{formatPrice(dish.price)}</strong>
                <span>{dish.weight}</span>
                {onAdd && <button type="button" onClick={() => onAdd(dish)}
                  aria-label={`Добавить в корзину — ${dish.title}. В корзине: ${quantities[dish.id] || 0}`}>
                  {quantities[dish.id] || ''}
                </button>}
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
        {pages > 1 && <nav aria-label="Страницы меню" className={styles.pages}>
          {Array.from({ length: pages }, (_, index) => (
            <button type="button" key={index} aria-current={currentPage === index + 1 ? 'page' : undefined}
              onClick={() => {
                setPage(index + 1)
                document.getElementById('catalog').scrollIntoView()
              }}>{index + 1}</button>
          ))}
        </nav>}
      </section>
      {selected && <DishDetails dish={selected} onAdd={onAdd} onClose={() => setSelected(null)} />}
    </>
  )
}
