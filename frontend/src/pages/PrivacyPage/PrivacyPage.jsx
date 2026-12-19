import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router'
import logo from '../../assets/images/logo-cream.svg'
import styles from './PrivacyPage.module.css'

function Policy({ modal }) {
  const Heading = modal ? 'h2' : 'h1'
  const Subheading = modal ? 'h3' : 'h2'
  return (
    <article className={styles.policy}>
      <Heading id="privacy-title" className={styles.title}>Политика конфиденциальности</Heading>
      <p className={styles.intro}>
        YUMO — учебный сервис доставки еды. Для демонстрации используйте вымышленные
        данные и отдельный пароль.
      </p>
      <Subheading>Какие данные нужны</Subheading>
      <p>
        При регистрации вы указываете имя, электронную почту, телефон и пароль.
        Почта и пароль нужны для входа. После регистрации браузер подставляет почту в форму входа.
        Имя, почта, телефон и роль отображаются в личном кабинете.
      </p>
      <Subheading>Как работает доставка</Subheading>
      <p>
        Для оформления заказа нужны адрес доставки и состав корзины. Комментарий можно оставить пустым.
        Информацию о заказе видят клиент, администратор и назначенный курьер. Курьер получает имя
        и телефон клиента, чтобы связаться с ним при доставке.
      </p>
      <Subheading>Где хранятся данные</Subheading>
      <p>
        В локальной версии профиль и история заказов хранятся в базе данных на компьютере, где запущен YUMO.
        Для проверки пароля сервер сохраняет его хеш с индивидуальной солью.
        Сервис не передаёт данные рекламным и аналитическим платформам.
      </p>
      <Subheading>Как работает вход</Subheading>
      <p>
        Чтобы после обновления страницы вам не пришлось входить снова, браузер хранит
        во вкладке временный ключ входа. Ключ действует до 24 часов. Нажмите «Выйти»,
        чтобы удалить ключ из вкладки и завершить сессию на сервере. Состав корзины хранится
        в той же вкладке до оформления заказа или выхода.
      </p>
      <Subheading>Как исправить или удалить данные</Subheading>
      <p>
        После выхода профиль остаётся в базе до удаления. Чтобы изменить или удалить данные,
        обратитесь к администратору учебного сервиса.
      </p>
    </article>
  )
}

export default function PrivacyPage({ modal = false }) {
  const dialog = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    return () => element.close()
  }, [modal])

  if (!modal) {
    return (
      <main className={styles.page}>
        <div className={styles.card}>
          <div className={styles.header}>
            <Link to="/" aria-label="YUMO — на главную"><img src={logo} alt="YUMO" width="104" /></Link>
            <Link className={styles.back} to="/">На главную</Link>
          </div>
          <Policy />
        </div>
      </main>
    )
  }

  return (
    <dialog ref={dialog} className={styles.card} aria-labelledby="privacy-title"
      onCancel={(event) => {
        event.preventDefault()
        navigate(-1)
      }}>
      <div className={styles.header}>
        <img src={logo} alt="YUMO" width="104" />
        <button type="button" aria-label="Закрыть" className={styles.close} onClick={() => navigate(-1)} />
      </div>
      <Policy modal />
    </dialog>
  )
}
