import { useRef, useState } from 'react'
import logo from '../../assets/images/logo-cream.svg'
import styles from './Header.module.css'

export default function Header({ cartCount = 0, onLogin, onCart }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)

  function handleKeyDown(event) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      menuButton.current.focus()
    }
  }

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <a className={styles.brand} href="#top" aria-label="YUMO — на главную">
          <img className={styles.logo} src={logo} alt="YUMO" />
          <span className={styles.description}>Доставка азиатской кухни</span>
        </a>

        <nav
          aria-label="Главное меню"
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
          }}
        >
          <button
            ref={menuButton}
            className={styles.toggle}
            type="button"
            aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={menuOpen}
            aria-controls="header-links"
            onClick={() => setMenuOpen(!menuOpen)}
          />

          <div id="header-links" className={styles.links}>
            <a className={styles.menu} href="#catalog" onClick={() => setMenuOpen(false)}>
              Всё меню
            </a>
            <button
              type="button"
              disabled={!onLogin}
              onClick={() => {
                setMenuOpen(false)
                onLogin()
              }}
            >
              Войти
            </button>
          </div>
        </nav>

        <button
          className={styles.cart}
          type="button"
          aria-label={`Корзина, товаров: ${cartCount}`}
          disabled={!onCart}
          onClick={onCart}
        >
          <span>Корзина · </span>{cartCount}
        </button>
      </div>
    </header>
  )
}
