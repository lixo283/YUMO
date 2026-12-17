import { useEffect, useRef, useState } from 'react'
import Header from '../../components/Header/Header'
import DishShowcase from '../../components/DishShowcase/DishShowcase'
import Cart from '../../components/Cart/Cart'
import Catalog from '../../components/Catalog/Catalog'
import { formatPrice, getMenu } from '../../services/menu'
import logo from '../../assets/images/logo-cream.svg'
import styles from './HomePage.module.css'

export default function HomePage() {
  const [dishes, setDishes] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [quantities, setQuantities] = useState({})
  const cart = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    getMenu(controller.signal)
      .then(setDishes)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    if (dishes?.length && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    }
  }, [dishes])

  if (!dishes?.length) {
    return (
      <main className={styles.message}>
        <img src={logo} alt="YUMO" width="140" />
        <p role="status">{failed ? 'Не удалось загрузить меню' : dishes ? 'Меню пока пусто' : 'Загружаем меню…'}</p>
        {(failed || dishes) && (
          <button type="button" onClick={() => {
            setDishes(null)
            setFailed(false)
            setAttempt(attempt + 1)
          }}>
            Обновить меню
          </button>
        )}
      </main>
    )
  }

  const cartCount = Object.values(quantities).reduce((sum, n) => sum + n, 0)
  const pair = dishes.filter(({ id }) => id === 'tonkotsu-ramen' || id === 'shrimp-udon')
  const openCart = () => cart.current.showModal()

  function addDish({ id }) {
    setQuantities((current) => ({ ...current, [id]: (current[id] || 0) + 1 }))
  }

  function setQuantity(id, quantity) {
    setQuantities((current) => ({ ...current, [id]: quantity }))
  }

  return (
    <>
      <DishShowcase dishes={dishes} quantities={quantities} onAdd={addDish}>
        <Header cartCount={cartCount} onCart={openCart} />
      </DishShowcase>

      <main id="catalog" tabIndex={-1} className={styles.content}>
        <nav className={styles.dock} aria-label="Разделы страницы">
          <a href="#top" aria-label="К началу страницы"><img src={logo} width="106" alt="YUMO" /></a>
          <a href="#catalog">Меню</a>
          {pair.length === 2 && <a href="#pair">На двоих</a>}
          <a href="#delivery">Доставка</a>
          <button type="button" onClick={openCart}>Корзина · {cartCount}</button>
        </nav>

        <Catalog dishes={dishes} quantities={quantities} onAdd={addDish} />

        {pair.length === 2 && (
          <section id="pair" className={styles.pair} aria-labelledby="pair-title">
            <h2 id="pair-title">На <em>двоих</em></h2>
            <p>Рамен тонкоцу с пряной свининой и удон с креветками в одном заказе.</p>
            <button type="button" onClick={() => {
              pair.forEach(addDish)
              openCart()
            }}>
              В корзину · {formatPrice(pair[0].price + pair[1].price)}
            </button>
          </section>
        )}
      </main>

      <footer id="delivery" className={styles.footer}>
        <div>
          <img src={logo} alt="YUMO" width="152" />
          <p>Доставка азиатской кухни</p>
        </div>
        <section>
          <h2>Доставка</h2>
          <details>
            <summary>Когда можно заказать?</summary>
            <p>Принимаем заказы ежедневно с 11:00 до 22:00.</p>
          </details>
          <details>
            <summary>Сколько стоит доставка?</summary>
            <p>Доставка стоит 150 ₽. Заказы от 1 200 ₽ привезём бесплатно.</p>
          </details>
          <details>
            <summary>Как упакован рамен?</summary>
            <p>Бульон привезём отдельно. Перед едой перелей его в миску с лапшой и добавь начинку.</p>
          </details>
        </section>
        <a href="#top">Наверх ↑</a>
      </footer>

      <Cart ref={cart} dishes={dishes} quantities={quantities} onChange={setQuantity} />
    </>
  )
}
