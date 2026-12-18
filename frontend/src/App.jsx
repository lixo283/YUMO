import { useState } from 'react'
import { Routes, Route } from 'react-router'
import GuestLayout from './layouts/GuestLayout/GuestLayout'
import HomePage from './pages/HomePage/HomePage'
import LoginPage from './pages/LoginPage/LoginPage'
import RegisterPage from './pages/RegisterPage/RegisterPage'
import NotFoundPage from './pages/NotFoundPage/NotFoundPage'

export default function App() {
  const [quantities, setQuantities] = useState({})

  return (
    <Routes>
      <Route path="/" element={<HomePage quantities={quantities} setQuantities={setQuantities} />} />
      <Route element={<GuestLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
