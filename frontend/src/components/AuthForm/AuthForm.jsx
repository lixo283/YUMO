import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { register } from '../../services/auth'
import { normalizeCredentials, validateCredentials } from '../../../../shared/authValidation.mjs'
import styles from './AuthForm.module.css'

function formatPhone(value) {
  const compact = value.replace(/[\s()-]/g, '')
  const parts = /^(?:\+?7|8)?(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(compact)
  return parts ? `+7 ${parts[1]} ${parts[2]}-${parts[3]}-${parts[4]}` : value
}

function Field({ label, name, error, hint, children, ...props }) {
  const descriptionId = `${name}-description`
  return (
    <div className={styles.field}>
      <label htmlFor={name}>{label}</label>
      <div className={styles.control}>
        <input
          id={name}
          name={name}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? descriptionId : undefined}
          {...props}
        />
        {children}
      </div>
      {error ? (
        <span className={styles.error} id={descriptionId} role="alert">{error}</span>
      ) : hint && <span className={styles.hint} id={descriptionId}>{hint}</span>}
    </div>
  )
}

export default function AuthForm({ registering = false }) {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { state } = location
  const [visible, setVisible] = useState(false)
  const [errors, setErrors] = useState({})
  const [pending, setPending] = useState(false)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  if (user) {
    const back = state?.returnTo
    const destination = user.role === 'client' && ['/checkout', '/account/orders', '/account/profile'].includes(back)
      ? back : '/account'
    return <Navigate to={destination} replace />
  }

  function onChange(event) {
    const field = event.target.name
    if (errors[field] || errors.form) setErrors({ ...errors, [field]: '', form: '' })
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const fields = normalizeCredentials(Object.fromEntries(new FormData(form)))
    if (registering) fields.phone = formatPhone(fields.phone)
    const invalid = validateCredentials(fields, registering)

    function showErrors(messages) {
      setErrors(messages)
      form.elements.namedItem(Object.keys(messages)[0])?.focus()
    }

    if (Object.keys(invalid).length) return showErrors(invalid)
    setErrors({})
    setPending(true)
    request.current = new AbortController()
    const { signal } = request.current
    const { email, password } = fields
    try {
      if (registering) {
        await register(fields, signal)
        if (!signal.aborted) navigate('/login', { replace: true, state: { registeredEmail: email, returnTo: state?.returnTo } })
      } else {
        await signIn({ email, password }, signal)
      }
    } catch (error) {
      if (signal.aborted) return
      const messages = {}
      for (const [field, reasons] of Object.entries(error.fields ?? {})) {
        if (form.elements.namedItem(field) && Array.isArray(reasons) && reasons[0]) messages[field] = reasons[0]
      }
      showErrors(Object.keys(messages).length ? messages : { form: error.message })
    } finally {
      if (!signal.aborted) setPending(false)
    }
  }

  const created = !registering && state?.registeredEmail
  const submitText = registering ? 'Зарегистрироваться' : 'Войти'
  const pendingText = registering ? 'Создаём аккаунт…' : 'Входим…'
  return (
    <>
      <h1>{registering ? 'Регистрация' : 'Вход в аккаунт'}</h1>
      {created ? (
        <p className={styles.success} role="status">Аккаунт создан. Введите пароль, чтобы войти.</p>
      ) : (
        <p className={styles.subtitle}>
          {registering ? 'Создайте аккаунт для первого заказа.' : 'Войдите, чтобы оформить заказ.'}
        </p>
      )}
      <form className={styles.form} onSubmit={onSubmit} onChange={onChange} noValidate aria-busy={pending}>
        {registering && (
          <Field label="Имя" name="name" autoComplete="given-name" placeholder="Алексей"
            error={errors.name} readOnly={pending} />
        )}
        <Field label="Электронная почта" name="email" type="email" autoComplete="username"
          placeholder="name@example.com" defaultValue={created || ''} error={errors.email} readOnly={pending} />
        {registering && (
          <Field label="Номер телефона" name="phone" type="tel" autoComplete="tel"
            placeholder="+7 900 000-00-00" onBlur={(event) => {
              event.target.value = formatPhone(event.target.value)
            }} error={errors.phone} readOnly={pending} />
        )}
        <Field label="Пароль" name="password" type={visible ? 'text' : 'password'}
          placeholder={registering ? 'Придумайте пароль' : 'Введите пароль'}
          autoComplete={registering ? 'new-password' : 'current-password'}
          hint={registering && 'От 3 символов, включая заглавную и строчную буквы и цифру.'}
          error={errors.password} readOnly={pending}>
          <button type="button" className={styles.eye} aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
            aria-pressed={visible} onClick={() => setVisible(!visible)} />
        </Field>
        {errors.form && <p className={styles.error} role="alert">{errors.form}</p>}
        <button className={styles.submit} disabled={pending} type="submit">
          {pending ? pendingText : submitText}
        </button>
      </form>
      <p className={styles.switch}>
        {registering ? <>Уже есть аккаунт? <Link to="/login" state={{ returnTo: state?.returnTo }}>Войти</Link></>
          : <>Нет аккаунта? <Link to="/register" state={{ returnTo: state?.returnTo }}>Зарегистрироваться</Link></>}
      </p>
      <p className={styles.privacy}>
        <Link to="/privacy" state={{ background: location }} aria-haspopup="dialog">
          Политика конфиденциальности
        </Link>
      </p>
    </>
  )
}
