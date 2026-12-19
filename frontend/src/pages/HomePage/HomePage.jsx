import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { Icon } from '../../components/Workspace/Workspace'
import Header from '../../components/Header/Header'
import DishShowcase from '../../components/DishShowcase/DishShowcase'
import Cart from '../../components/Cart/Cart'
import Catalog from '../../components/Catalog/Catalog'
import { formatPrice, getMenu } from '../../services/menu'
import logo from '../../assets/images/logo-cream.svg'
import styles from './HomePage.module.css'

export default function HomePage({ cart }) {
  const [dishes, setDishes] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const dialog = useRef(null)
  const { quantities, count: cartCount, add: addDish } = cart
  const { user } = useAuth()
  const shopping = !user || user.role === 'client'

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
        {(failed || dishes) && <Link to={user ? '/account' : '/login'}>{user ? 'Личный кабинет' : 'Войти'}</Link>}
      </main>
    )
  }

  const pair = dishes.filter(({ id }) => id === 'tonkotsu-ramen' || id === 'shrimp-udon')
  const openCart = () => dialog.current.showModal()

  return (
    <>
      <DishShowcase dishes={dishes} quantities={quantities} onAdd={shopping ? addDish : null}>
        <Header cartCount={cartCount} onCart={shopping ? openCart : null} />
      </DishShowcase>

      <main id="catalog" tabIndex={-1} className={styles.content}>
        <nav className={styles.dock} aria-label="Разделы страницы">
          <a href="#top" aria-label="К началу страницы"><img src={logo} width="106" alt="YUMO" /></a>
          <a href="#catalog">Меню</a>
          {shopping && pair.length === 2 && <a href="#pair">На двоих</a>}
          <a href="#delivery">Доставка</a>
          {user && <Link to="/account" className={styles.account} aria-label="В кабинет">
            <Icon name="user" /><span>В кабинет</span>
          </Link>}
          {shopping && <button type="button" onClick={openCart}>Корзина · {cartCount}</button>}
        </nav>

        <Catalog dishes={dishes} quantities={quantities} onAdd={shopping ? addDish : null} />

        {shopping && pair.length === 2 && (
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
            <summary>Сколько стоит доставка?</summary>
            <p>Доставка стоит 150 ₽. Заказы от 1 200 ₽ привезём бесплатно.</p>
          </details>
          <details>
            <summary>Как упакован рамен?</summary>
            <p>Бульон привезём отдельно. Перед едой перелей его в миску с лапшой и добавь начинку.</p>
          </details>
        </section>
        <p className={styles.hours}>
          Ежедневно <span>с <time>11:00</time> до <time>22:00</time></span>
        </p>
      </footer>

      {shopping && <Cart ref={dialog} dishes={dishes} cart={cart} />}
    </>
  )
}
