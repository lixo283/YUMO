import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { roleNames } from '../../services/orderRules'
import logo from '../../assets/images/logo-cream.svg'
import Landscape from './Landscape'
import s from './Workspace.module.css'

const icons = import.meta.glob('../../assets/icons/*.svg', { eager: true, import: 'default' })
const sections = {
  admin: [['/admin', 'Обзор', 'layout-dashboard'], ['/admin/orders', 'Заказы', 'clipboard-list'], ['/admin/products', 'Товары', 'utensils']],
  courier: [['/courier', 'Активные заказы', 'bike'], ['/courier/history', 'История', 'clock']],
  client: [['/account/orders', 'Мои заказы', 'clipboard-list'], ['/checkout', 'Корзина', 'shopping-bag']],
}

const roleHome = role => sections[role]?.[0][0] ?? '/403'

export function Icon({ name }) {
  return <i aria-hidden="true" className={s.icon} style={{ '--icon': `url("${icons[`../../assets/icons/${name}.svg`]}")` }} />
}

export function Banner({ title, accent, children }) {
  const { user } = useAuth()
  return (
    <header className={s.banner}>
      <div className={s.landscape} data-role={user.role}>
        {user.role !== 'client' && <Landscape role={user.role} />}
      </div>
      <div className={s.heading}>
        <h1>{title} <em>{accent}</em></h1>
        {children}
      </div>
    </header>
  )
}

export function Dialog({ title, onClose, children, busy = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={s.dialog} aria-labelledby="dialog-heading" onCancel={event => {
      event.preventDefault()
      if (!busy) onClose()
    }}>
      <div className={s.row}>
        <h2 id="dialog-heading">{title}</h2>
        <button type="button" className={s.iconButton} aria-label="Закрыть" onClick={onClose} disabled={busy}><Icon name="x" /></button>
      </div>
      {children}
    </dialog>
  )
}

export function Feedback({ error, refresh, children = 'Загружаем…' }) {
  return (
    <div className={s.feedback}>
      {error ? <><p role="alert" className={s.error}>{error}</p>
        <button type="button" className={s.secondary} onClick={refresh}>Повторить</button></> :
        <p role="status">{children}</p>}
    </div>
  )
}

export function RequireRole({ role }) {
  const { checking, user, sessionError, retry } = useAuth()
  const { pathname } = useLocation()
  if (checking || (!user && sessionError)) return <Feedback error={sessionError} refresh={retry}>Проверяем сессию…</Feedback>
  if (!user) return <Navigate to="/login" state={{ returnTo: pathname }} replace />
  if (!Object.hasOwn(sections, user.role) || (role && user.role !== role)) return <Navigate to="/403" replace />
  return <Outlet />
}

export function AccountRedirect() {
  return <Navigate to={roleHome(useAuth().user.role)} replace />
}

function Navigation({ close, count }) {
  const { user, signOut, loggingOut, sessionError } = useAuth()
  return (
    <>
      <nav className={s.nav} aria-label="Разделы кабинета">
        {sections[user.role].map(([path, text, icon]) => (
          <NavLink key={path} to={path} end={path !== '/account/orders'} onClick={close}>
            <Icon name={icon} />{text}
            {path === '/checkout' && count > 0 && <span>{count}</span>}
          </NavLink>
        ))}
        <NavLink to="/account/profile" onClick={close}><Icon name="user" />Мой профиль</NavLink>
        <Link to="/#catalog" onClick={close}><Icon name="soup" />В меню<Icon name="arrow-up-right" /></Link>
      </nav>
      <div className={s.identity}>
        <div className={s.avatar}>{user.name.slice(0, 1)}</div>
        <div><strong title={user.name}>{user.name}</strong><small title={user.email}>{user.email}</small></div>
        <button type="button" className={s.iconButton} disabled={loggingOut} title="Выйти" aria-label="Выйти"
          onClick={signOut}><Icon name="log-out" /></button>
      </div>
      {sessionError && <p className={s.error} role="alert">{sessionError}</p>}
    </>
  )
}

export default function Workspace({ count }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className={s.workspace}>
      <aside className={s.sidebar}>
        <Link className={s.brand} to="/" aria-label="YUMO — на главную"><img src={logo} width="126" alt="YUMO" /></Link>
        <p className={s.caption}>{roleNames[user.role]}</p>
        <button className={s.menuButton} type="button" aria-label="Открыть меню" onClick={() => setOpen(true)}>
          <Icon name="menu" />
        </button>
        <div className={s.desktop}><Navigation count={count} /></div>
      </aside>
      {open && <Dialog title="Разделы" onClose={() => setOpen(false)}>
        <Navigation count={count} close={() => setOpen(false)} />
      </Dialog>}
      <main className={s.main}><Outlet /></main>
    </div>
  )
}
