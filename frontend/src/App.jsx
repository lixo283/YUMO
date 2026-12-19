import { useState } from 'react'
import { Routes, Route, useLocation } from 'react-router'
import GuestLayout from './layouts/GuestLayout/GuestLayout'
import HomePage from './pages/HomePage/HomePage'
import LoginPage from './pages/LoginPage/LoginPage'
import RegisterPage from './pages/RegisterPage/RegisterPage'
import AccountPage from './pages/AccountPage/AccountPage'
import PrivacyPage from './pages/PrivacyPage/PrivacyPage'
import NotFoundPage from './pages/NotFoundPage/NotFoundPage'

export default function App() {
  const [quantities, setQuantities] = useState({})
  const location = useLocation()
  const background = location.pathname === '/privacy' ? location.state?.background : null

  return (
    <>
      <Routes location={background ?? location}>
        <Route path="/" element={<HomePage quantities={quantities} setQuantities={setQuantities} />} />
        <Route element={<GuestLayout variant="paper" />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<GuestLayout />}>
          <Route path="/account" element={<AccountPage />} />
        </Route>
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route element={<GuestLayout variant="system" />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      {background && <PrivacyPage modal />}
    </>
  )
}
