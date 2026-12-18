import { Link, Navigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import styles from './AccountPage.module.css'

const roleNames = {
  admin: 'Администратор',
  courier: 'Курьер',
  client: 'Клиент',
}

export default function AccountPage() {
  const { user, signOut, loggingOut, sessionError } = useAuth()

  if (!user) return <Navigate to="/login" state={{ fromAccount: true }} replace />

  return (
    <>
      <h1>Личный кабинет</h1>
      <dl className={styles.profile}>
        <dt>Роль</dt>
        <dd>{roleNames[user.role] ?? user.role}</dd>
        <dt>Имя</dt>
        <dd>{user.name}</dd>
        <dt>Электронная почта</dt>
        <dd>{user.email}</dd>
        {user.phone && <><dt>Номер телефона</dt><dd>{user.phone}</dd></>}
      </dl>
      {sessionError && <p className={styles.error} role="alert">{sessionError}</p>}
      <div className={styles.actions}>
        <Link to="/#catalog">{user.role === 'client' ? 'Выбрать блюда' : 'Перейти в меню'}</Link>
        <button type="button" disabled={loggingOut} onClick={signOut}>
          {loggingOut ? 'Выходим…' : 'Выйти'}
        </button>
      </div>
    </>
  )
}
