import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../../auth/AuthContext'
import { formatPrice, photoUrl } from '../../services/menu'
import { getOrders } from '../../services/orders'
import { statusLabels, orderDate } from '../../services/orderRules'
import useList from '../../hooks/useList'
import OrderDetails, { Contact, OrderActions, Status } from '../../components/Orders/OrderDetails'
import { Banner, Dialog, Feedback, Icon } from '../../components/Workspace/Workspace'
import styles from '../../components/Orders/Orders.module.css'
import s from '../../components/Workspace/Workspace.module.css'

const stats = [
  ['new', 'Новые', 'shopping-bag'],
  ['in_progress', 'В работе', 'bike'],
  ['delivered', 'Доставлены', 'circle-check'],
  ['cancelled', 'Отменены', 'circle-x'],
]

function Summary({ orders }) {
  return (
    <div className={styles.stats}>
      {stats.map(([status, title, icon]) => (
        <Link key={status} to={`/admin/orders?status=${status}`} data-status={status}>
          <span>{title}</span><Icon name={icon} />
          <strong>{orders.filter(order => order.status === status).length}</strong>
        </Link>
      ))}
    </div>
  )
}

function Table({ orders, admin, onOpen }) {
  return (
    <table className={styles.table}>
      <thead><tr>
        <th>Заказ</th><th>{admin ? 'Клиент' : 'Состав'}</th><th>Статус</th><th>Сумма</th><th>Детали</th>
      </tr></thead>
      <tbody>
        {orders.map(order => (
          <tr key={order.id}>
            <th scope="row">№{order.id}<time dateTime={order.created_at}>{orderDate(order.created_at)}</time></th>
            <td>
              {admin ? <>{order.client.name}<small>{order.delivery_address}</small></> :
                <div className={styles.photos}>
                  {order.items.slice(0, 3).map(item => (
                    <img key={item.product_id} src={photoUrl(item.image_url)} alt={item.title} width="46" height="46" />
                  ))}
                  {order.items.length > 3 && <small>+{order.items.length - 3}</small>}
                </div>}
            </td>
            <td><Status status={order.status} /></td>
            <td>{formatPrice(order.total)}</td>
            <td><button className={s.iconButton} type="button" aria-label={`Подробнее о заказе №${order.id}`}
              onClick={() => onOpen(order.id)}><Icon name="chevron-right" /></button></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Deliveries({ orders, onOpen, onUpdate }) {
  return (
    <div className={styles.deliveries}>
      {orders.map(order => (
        <article className={s.panel} key={order.id}>
          <strong aria-label={`Заказ №${order.id}, ${statusLabels[order.status]}`}>Заказ №{order.id}</strong>
          <h2><Icon name="map-pin" />{order.delivery_address}</h2>
          <Contact person={order.client} />
          <p className={s.muted}>{order.comment || 'Без комментария'}</p>
          <div className={s.row}>
            <button type="button" className={s.link} onClick={() => onOpen(order.id)}>Состав заказа<Icon name="chevron-right" /></button>
            <strong>{formatPrice(order.total)}</strong>
          </div>
          <OrderActions order={order} onUpdate={onUpdate} compact />
        </article>
      ))}
    </div>
  )
}

export default function OrdersPage({ cart, overview = false, history = false }) {
  const { user: { role } } = useAuth()
  const { items: orders, error, refresh } = useList(getOrders, true)
  const [params, setParams] = useSearchParams()
  const [selected, setSelected] = useState(null)
  const [today] = useState(() => new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }))
  const [notice, setNotice] = useState('')
  const admin = role === 'admin'
  const courier = role === 'courier'
  const active = courier && !history
  const title = overview ? ['Обзор', 'заказов'] : admin ? ['Все', 'заказы'] :
    history ? ['История', 'доставок'] : active ? ['Активные', 'заказы'] : ['Мои', 'заказы']
  const filter = params.get('status') || ''
  const order = orders?.find(item => item.id === selected)
  const list = (orders ?? []).filter(item => {
    if (!courier) return true
    const finished = ['cancelled', 'delivered'].includes(item.status)
    return history ? finished : !finished
  })
  const results = overview ? list.slice(0, 6) : list.filter(item => !filter || item.status === filter)
  const assigned = list.filter(item => item.status === 'assigned').length

  function updated(result) {
    setNotice(`Заказ №${result.id} · ${statusLabels[result.status]}`)
    setSelected(null)
    refresh()
  }

  return (
    <>
      <Banner title={title[0]} accent={title[1]}>
        {overview ? <p>{today} <Link className={styles.assigned} to="/admin/orders?status=assigned">Назначено · {assigned}</Link></p> :
          active ? <p>Назначено · {assigned} &nbsp; В пути · {list.length - assigned}</p> :
          role === 'client' ? <Link className={styles.menu} to="/#catalog">Выбрать блюда<Icon name="arrow-up-right" /></Link> :
          <p>Всего заказов · {list.length}</p>}
      </Banner>
      {error && <Feedback error={error} refresh={refresh} />}
      {!orders && !error && <Feedback />}
      {orders && <>
        {overview && <Summary orders={orders} />}
        <div className={styles.toolbar}>
          {overview ? <>
            <h2>Последние заказы</h2>
            <Link className={s.link} to="/admin/orders">Все заказы<Icon name="arrow-right" /></Link>
          </> : active ? <h2>Маршрут</h2> :
            <select className={s.control} aria-label="Фильтр по статусу" value={filter}
              onChange={event => setParams(event.target.value ? { status: event.target.value } : {})}>
              <option value="">Все статусы</option>
              {Object.entries(statusLabels).filter(([id]) => !history || ['delivered', 'cancelled'].includes(id))
                .map(([id, label]) => <option value={id} key={id}>{label}</option>)}
            </select>}
          {!overview && <button type="button" aria-label="Обновить заказы" className={s.iconButton} onClick={refresh}>
            <Icon name="refresh-cw" />
          </button>}
        </div>
        {notice && <p role="status" className={s.notice}>{notice}</p>}
        {!results.length ? (
          <div className={s.feedback}>
            <Icon name="package-open" />
            <p role="status">{filter ? 'Нет заказов с таким статусом' : active ? 'Сейчас нет назначенных заказов' : 'Здесь пока нет заказов'}</p>
            {filter && <button className={s.secondary} type="button" onClick={() => setParams({})}>Все статусы</button>}
          </div>
        ) : active ? <Deliveries orders={results} onOpen={setSelected} onUpdate={updated} /> :
          <Table orders={results} admin={admin} onOpen={setSelected} />}
        {order && (
          <Dialog title={`Заказ №${order.id}`} onClose={() => setSelected(null)}>
            <OrderDetails order={order} onUpdate={updated} />
            {cart && ['delivered', 'cancelled'].includes(order.status) && (
              <Link className={styles.repeat} to="/checkout" onClick={() => {
                for (const item of order.items) {
                  const existing = cart.quantities[item.product_id] ?? 0
                  cart.setQuantity(item.product_id, existing + item.quantity)
                }
              }}>Добавить снова в корзину</Link>
            )}
          </Dialog>
        )}
      </>}
    </>
  )
}
