import { Link, Outlet } from 'react-router'
import logo from '../../assets/images/logo-cream.svg'
import styles from './GuestLayout.module.css'

export default function GuestLayout() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/" aria-label="YUMO — на главную">
          <img src={logo} alt="YUMO" width="135" />
        </Link>
        <Link className={styles.back} to="/">На главную</Link>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
