import { Link } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { roleNames } from '../../services/orderRules'
import { Banner } from '../../components/Workspace/Workspace'
import styles from './AccountPage.module.css'
import s from '../../components/Workspace/Workspace.module.css'

export default function AccountPage() {
  const { user, signOut, loggingOut, sessionError } = useAuth()

  return (
    <>
      <Banner title="Мой" accent="профиль" />
      <section className={s.panel}>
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
          <button type="button" disabled={loggingOut} onClick={() => signOut()}>
            {loggingOut ? 'Выходим…' : 'Выйти'}
          </button>
        </div>
      </section>
    </>
  )
}
