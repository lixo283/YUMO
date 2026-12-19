import { Routes, Route, Link, useLocation } from 'react-router'
import GuestLayout from './layouts/GuestLayout/GuestLayout'
import HomePage from './pages/HomePage/HomePage'
import LoginPage from './pages/LoginPage/LoginPage'
import RegisterPage from './pages/RegisterPage/RegisterPage'
import AccountPage from './pages/AccountPage/AccountPage'
import PrivacyPage from './pages/PrivacyPage/PrivacyPage'
import NotFoundPage from './pages/NotFoundPage/NotFoundPage'
import Workspace, { AccountRedirect, RequireRole } from './components/Workspace/Workspace'
import OrdersPage from './pages/OrdersPage/OrdersPage'
import ProductsPage from './pages/ProductsPage/ProductsPage'
import CheckoutPage, { ConfirmationPage } from './pages/CheckoutPage/CheckoutPage'
import useCart from './hooks/useCart'

export default function App() {
  const cart = useCart()
  const location = useLocation()
  const background = location.pathname === '/privacy' ? location.state?.background : null

  return (
    <>
      <Routes location={background ?? location}>
        <Route path="/" element={<HomePage cart={cart} />} />
        <Route element={<GuestLayout variant="paper" />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<RequireRole />}>
          <Route path="/account" element={<AccountRedirect />} />
          <Route element={<Workspace count={cart.count} />}>
            <Route path="/account/profile" element={<AccountPage />} />
            <Route element={<RequireRole role="client" />}>
              <Route path="/account/orders" element={<OrdersPage cart={cart} />} />
              <Route path="/account/orders/:id" element={<ConfirmationPage />} />
              <Route path="/checkout" element={<CheckoutPage cart={cart} />} />
            </Route>
            <Route element={<RequireRole role="admin" />}>
              <Route path="/admin" element={<OrdersPage overview />} />
              <Route path="/admin/orders" element={<OrdersPage />} />
              <Route path="/admin/products" element={<ProductsPage />} />
            </Route>
            <Route element={<RequireRole role="courier" />}>
              <Route path="/courier" element={<OrdersPage />} />
              <Route path="/courier/history" element={<OrdersPage history />} />
            </Route>
          </Route>
        </Route>
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route element={<GuestLayout variant="system" />}>
          <Route path="/403" element={<><h1>403 — Доступ запрещён</h1><Link to="/account">В личный кабинет</Link></>} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      {background && <PrivacyPage modal />}
    </>
  )
}
