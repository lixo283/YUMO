import { Link } from 'react-router'
import { formatPrice } from '../../services/menu'
import { cartSummary } from '../../services/orderRules'
import styles from './Cart.module.css'

export function CartRows({ items, cart, disabled = false }) {
  const { quantities, setQuantity } = cart
  return items.map(({ id, title, image, price, alcoholic }) => (
    <div key={id} className={styles.row}>
      <img src={image} alt="" width="62" height="62" />
      <div className={styles.title}>
        <h3>{title}{alcoholic && ' 18+'}</h3>
        <span>{formatPrice(price)} за шт.</span>
      </div>
      <div className={styles.quantity}>
        <button type="button" disabled={disabled} aria-label={`Уменьшить — ${title}`}
          onClick={() => setQuantity(id, quantities[id] - 1)}>−</button>
        {quantities[id]}
        <button type="button" disabled={disabled || quantities[id] >= 99} aria-label={`Увеличить — ${title}`}
          onClick={() => setQuantity(id, quantities[id] + 1)}>+</button>
      </div>
      <strong>{formatPrice(price * quantities[id])}</strong>
      <button className={styles.remove} type="button" disabled={disabled} aria-label={`Удалить — ${title}`}
        onClick={() => setQuantity(id, 0)} />
    </div>
  ))
}

export default function Cart({ ref, dishes, cart }) {
  const { items, total, missing } = cartSummary(dishes, cart.quantities)
  return (
    <dialog ref={ref} className={styles.cart} aria-labelledby="cart-title">
      <div className={styles.heading}>
        <h2 id="cart-title">Корзина</h2>
        <button type="button" aria-label="Закрыть корзину" onClick={() => ref.current.close()}>×</button>
      </div>
      <CartRows items={items} cart={cart} />
      {missing.length > 0 && <p className={styles.missing}>
        Некоторые блюда больше недоступны.
        <button type="button" onClick={() => missing.forEach(id => cart.setQuantity(id, 0))}>Убрать недоступные</button>
      </p>}
      <p className={styles.total} role="status">
        {items.length ? `Сумма блюд · ${formatPrice(total)}` : 'Корзина пока пуста'}
      </p>
      {items.length > 0 && <Link className={styles.checkout} to="/checkout">Перейти к оформлению</Link>}
      <a href="#catalog" onClick={() => ref.current.close()}>Вернуться в меню</a>
    </dialog>
  )
}
