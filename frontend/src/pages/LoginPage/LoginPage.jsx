import { Link } from 'react-router'

export default function LoginPage() {
  return (
    <>
      <h1>Вход в аккаунт</h1>
      <p>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
    </>
  )
}
