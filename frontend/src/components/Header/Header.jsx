import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import logo from '../../assets/images/logo-cream.svg'
import styles from './Header.module.css'

export default function Header({ cartCount = 0, onCart }) {
  const { user, checking, sessionError, retry, signOut, loggingOut } = useAuth()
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
            <a href="#catalog" onClick={() => setMenuOpen(false)}>
              Всё меню
            </a>
            {checking ? <span role="status">Проверяем сессию…</span> : user ? (
              <>
                <Link to="/account">Личный кабинет</Link>
                <button type="button" disabled={loggingOut} onClick={async () => {
                  if (await signOut()) setMenuOpen(false)
                }}>
                  {loggingOut ? 'Выходим…' : 'Выйти'}
                </button>
              </>
            ) : sessionError ? (
              <button type="button" onClick={retry}>Повторить вход</button>
            ) : (
              <>
                <Link to="/login">Войти</Link>
                <Link to="/register">Регистрация</Link>
              </>
            )}
            {sessionError && <span className={styles.error} role="alert">{sessionError}</span>}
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
