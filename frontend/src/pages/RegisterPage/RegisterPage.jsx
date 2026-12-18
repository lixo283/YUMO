import { Link } from 'react-router'

export default function RegisterPage() {
  return (
    <>
      <h1>Регистрация</h1>
      <p>Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </>
  )
}
