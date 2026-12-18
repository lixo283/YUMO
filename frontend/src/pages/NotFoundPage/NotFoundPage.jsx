import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <>
      <h1>404 — Страница не найдена</h1>
      <Link to="/#catalog">Перейти в меню</Link>
    </>
  )
}
