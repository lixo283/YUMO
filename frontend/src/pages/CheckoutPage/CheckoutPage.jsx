import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { CartRows } from '../../components/Cart/Cart'
import OrderDetails from '../../components/Orders/OrderDetails'
import { Banner, Feedback, Icon } from '../../components/Workspace/Workspace'
import s from '../../components/Workspace/Workspace.module.css'
import useList from '../../hooks/useList'
import { getMenu, formatPrice } from '../../services/menu'
import { createOrder, getOrders } from '../../services/orders'
import { cartSummary, shippingFee, toMoney } from '../../services/orderRules'
import styles from './CheckoutPage.module.css'

export function ConfirmationPage() {
  const { id } = useParams()
  const { items, error, refresh } = useList(getOrders, true)
  if (error || !items) return <Feedback error={error} refresh={refresh} />
  const order = items.find(item => String(item.id) === id)
  if (!order) return <div className={s.feedback}>
    <p>Заказ не найден</p><Link className={s.primary} to="/account/orders">Мои заказы</Link>
  </div>
  return (
    <div className={styles.confirmed}>
      <Banner title="Заказ" accent={order.status === 'new' ? 'оформлен' : 'в деталях'} />
      <section className={s.panel}>
        <h2>Заказ №{order.id}</h2>
        <OrderDetails order={order} onUpdate={refresh} />
        <Link className={s.primary} to="/account/orders">Мои заказы</Link>
      </section>
    </div>
  )
}

export default function CheckoutPage({ cart }) {
  const { user } = useAuth()
  const { items: dishes, error, refresh } = useList(getMenu)
  const navigate = useNavigate()
  const [failure, setFailure] = useState('')
  const [pending, setPending] = useState(false)
  const { items, total, missing } = cartSummary(dishes ?? [], cart.quantities)
  const delivery = shippingFee(total)

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const address = form.elements.address.value.trim()
    if (!address) {
      form.elements.address.focus()
      return setFailure('Укажите адрес доставки.')
    }
    setFailure('')
    setPending(true)
    try {
      const order = await createOrder({
        delivery_address: address, comment: form.elements.comment.value.trim(),
        items: items.map(({ id }) => ({ product_id: id, quantity: cart.quantities[id] })),
      })
      cart.clear()
      navigate('/account/orders/' + order.id, { replace: true })
    } catch (error) {
      setFailure(error.message)
      refresh()
    } finally {
      setPending(false)
    }
  }

  if (error || !dishes) return <Feedback error={error} refresh={refresh} />
  return (
    <>
      <Banner title="Ваш" accent="заказ" />
      {missing.length > 0 && <div className={s.feedback}>
        <p role="alert">Некоторые блюда больше недоступны. Уберите их, чтобы продолжить.</p>
        <button type="button" className={s.secondary} onClick={() => missing.forEach(id => cart.setQuantity(id, 0))}>Убрать недоступные</button>
      </div>}
      {items.length ? (
        <div className={styles.checkout}>
          <section className={s.panel}>
            <div className={s.row}>
              <h2>Корзина</h2>
              <Link className={s.link} to="/#catalog"><Icon name="plus" />Добавить</Link>
            </div>
            <CartRows items={items} cart={cart} disabled={pending} />
            <p className={s.muted}>{delivery ? `До бесплатной доставки ещё ${formatPrice(1200 - total)}` : 'Доставим бесплатно'}</p>
          </section>
          <section className={s.panel}>
            <h2>Доставка</h2>
            <p className={s.muted}>{user.name} · {user.phone}</p>
            <form className={s.form} onSubmit={submit}>
              <label className={s.label}>Адрес доставки
                <input className={s.control} name="address" placeholder="Улица, дом, квартира" autoComplete="street-address"
                  maxLength={250} required readOnly={pending} />
              </label>
              <label className={s.label}>Комментарий к заказу
                <textarea className={s.control} name="comment" rows={3} placeholder="Подъезд, этаж, домофон" maxLength={500} readOnly={pending} />
              </label>
              <div className={s.row}><span>Блюда</span><span>{formatPrice(total)}</span></div>
              <div className={s.row}><span>Доставка</span><span>{delivery ? formatPrice(delivery) : 'Бесплатно'}</span></div>
              <div className={s.row}><strong>Итого</strong><strong>{formatPrice(toMoney(total + delivery))}</strong></div>
              {failure && <p className={s.error} role="alert">{failure}</p>}
              <button type="submit" className={s.primary} disabled={pending || missing.length > 0}>{pending ? 'Оформляем…' : 'Оформить заказ'}</button>
            </form>
          </section>
        </div>
      ) : <div className={s.feedback}>
        <p>Корзина пока пуста</p><Link className={s.primary} to="/#catalog">Выбрать блюда</Link>
      </div>}
    </>
  )
}
