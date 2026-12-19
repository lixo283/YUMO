import { Link, Outlet } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import PaperScene from '../../components/PaperScene/PaperScene'
import logo from '../../assets/images/logo-cream.svg'
import styles from './GuestLayout.module.css'

function SessionContent() {
  const { checking, user, sessionError, retry } = useAuth()
  if (checking) return <p role="status">Проверяем сессию…</p>
  if (!user && sessionError) {
    return (
      <>
        <p role="alert">{sessionError}</p>
        <button className={styles.retry} type="button" onClick={retry}>Повторить</button>
      </>
    )
  }
  return <Outlet />
}

export default function GuestLayout({ variant = 'auth' }) {
  const system = variant === 'system'

  return (
    <div className={system ? styles.page : `${styles.page} ${styles[variant]}`}>
      <header className={styles.header}>
        <Link to="/" aria-label="YUMO — на главную">
          <img src={logo} alt="YUMO" width="135" />
        </Link>
        <Link className={styles.back} to={system ? '/' : '/#catalog'}>
          {system ? 'На главную' : 'Вернуться в меню'}
        </Link>
      </header>
      <main className={system ? styles.content : styles.panel}>
        {variant === 'paper' && <PaperScene />}
        {system ? <Outlet /> : <SessionContent />}
      </main>
    </div>
  )
}
