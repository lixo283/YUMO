import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { formatPrice, photoUrl } from '../../services/menu'
import { orderDate, canCancel, nextStatus, statusLabels } from '../../services/orderRules'
import { assignCourier, cancelOrder, getCouriers, updateStatus } from '../../services/orders'
import useList from '../../hooks/useList'
import { Feedback, Icon } from '../Workspace/Workspace'
import s from '../Workspace/Workspace.module.css'
import styles from './Orders.module.css'

export function Status({ status }) {
  return <span className={styles.status} data-status={status}>{statusLabels[status] ?? status}</span>
}

export function Contact({ person }) {
  return (
    <a className={styles.contact} href={`tel:${person.phone.replace(/[^\d+]/g, '')}`}>
      <Icon name="phone" />{person.name} · {person.phone}
    </a>
  )
}

export function Receipt({ order }) {
  return (
    <div className={styles.receipt}>
      {order.items.map(item => (
        <div className={styles.item} key={item.product_id}>
          <img alt="" src={photoUrl(item.image_url)} width="52" height="52" />
          <div>{item.title}{item.alcoholic && ' 18+'}
            <p className={s.muted}>{item.quantity} × {formatPrice(item.price)}</p>
          </div>
          <strong>{formatPrice(item.line_total)}</strong>
        </div>
      ))}
      <div className={s.row}><span>Доставка</span><span>{order.delivery_fee ? formatPrice(order.delivery_fee) : 'Бесплатно'}</span></div>
      <div className={s.row}><strong>Итого</strong><strong>{formatPrice(order.total)}</strong></div>
    </div>
  )
}

function Assignment({ onAssign, pending }) {
  const { items, error, refresh } = useList(getCouriers)
  if (error || !items) return <Feedback error={error} refresh={refresh} />
  if (!items.length) return <p className={s.muted}>Нет доступных курьеров</p>
  return (
    <form className={s.form} onSubmit={event => {
      event.preventDefault()
      onAssign(Number(event.currentTarget.elements.courier.value))
    }}>
      <label className={s.label}>Курьер
        <select name="courier" className={s.control} required defaultValue="">
          <option value="" disabled>Выберите курьера</option>
          {items.map(courier => <option key={courier.id} value={courier.id}>{courier.name} · {courier.email}</option>)}
        </select>
      </label>
      <button type="submit" className={s.primary} disabled={pending}>Назначить курьера</button>
    </form>
  )
}

export function OrderActions({ order, onUpdate, compact = false }) {
  const { user: { role } } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const { id, status } = order
  const admin = role === 'admin'
  const allowed = canCancel(status, role)

  async function run(action) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const updated = await action()
      setConfirming(false)
      onUpdate(updated)
    } catch (error) {
      setError(error.message)
    } finally {
      setPending(false)
    }
  }

  function cancel(event) {
    event.preventDefault()
    const reason = event.currentTarget.elements.reason?.value.trim()
    if (admin && !reason) return setError('Укажите причину отмены.')
    run(() => admin ? updateStatus(id, role, 'cancelled', reason) : cancelOrder(id))
  }

  if (!allowed && !(role === 'courier' && nextStatus[status])) return null
  return (
    <div className={styles.controls}>
      {error && <p className={s.error} role="alert">{error}</p>}
      {confirming ? (
        <form className={s.form} onSubmit={cancel}>
          <strong>Отменить заказ №{id}?</strong>
          {admin && <label className={s.label}>Причина отмены
            <textarea name="reason" required maxLength={300} rows={2} className={s.control} />
          </label>}
          <div className={s.actions}>
            <button type="button" className={s.secondary} disabled={pending}
              onClick={() => { setConfirming(false); setError('') }}>Вернуться</button>
            <button type="submit" className={s.danger} disabled={pending}>Подтвердить отмену</button>
          </div>
        </form>
      ) : (
        <>
          {admin && status === 'new' && <Assignment pending={pending} onAssign={courier => run(() => assignCourier(id, courier))} />}
          {role !== 'client' && nextStatus[status] && (
            <div className={s.actions}>
              {status === 'assigned' && (
                <button className={s.primary} type="button" disabled={pending}
                  onClick={() => run(() => updateStatus(id, role, 'in_progress'))}>
                  <Icon name="bike" />Взять в работу
                </button>
              )}
              {(status === 'in_progress' || compact) && (
                <button className={status === 'in_progress' ? s.primary : s.secondary} type="button"
                  disabled={pending || status !== 'in_progress'} onClick={() => run(() => updateStatus(id, role, 'delivered'))}>
                  <Icon name="check" />Доставлено
                </button>
              )}
            </div>
          )}
          {allowed && <button className={s.danger} type="button" disabled={pending}
            onClick={() => setConfirming(true)}>Отменить заказ</button>}
        </>
      )}
    </div>
  )
}

export default function OrderDetails({ order, onUpdate }) {
  const { user } = useAuth()
  const steps = ['new', 'assigned', 'in_progress', 'delivered']
  return (
    <>
      <time className={s.muted} dateTime={order.created_at}>{orderDate(order.created_at)}</time>
      {order.status === 'cancelled' ? (
        <p className={s.error}>Причина отмены — {order.cancel_reason || 'Не указана'}</p>
      ) : (
        <ol className={styles.progress} aria-label="Ход заказа">
          {steps.map((step, index) => (
            <li key={step} data-done={index <= steps.indexOf(order.status)}
              aria-current={step === order.status ? 'step' : undefined}>{statusLabels[step]}</li>
          ))}
        </ol>
      )}
      <div className={styles.details}>
        <p><span>Адрес доставки</span>{order.delivery_address}</p>
        <p><span>Комментарий</span>{order.comment || 'Без комментария'}</p>
        {user.role !== 'client' && <div><span>Клиент</span><Contact person={order.client} />
          {order.client.email && <p>{order.client.email}</p>}</div>}
        {user.role !== 'courier' && !(user.role === 'admin' && order.status === 'new') && <div><span>Курьер</span>
          {order.courier ? <Contact person={order.courier} /> : 'Не назначен'}</div>}
      </div>
      <Receipt order={order} />
      {onUpdate && <OrderActions order={order} onUpdate={onUpdate} key={order.status} />}
    </>
  )
}
