import { formatPrice } from '../../services/menu'
import styles from './Cart.module.css'

export default function Cart({ ref, dishes, quantities, onChange }) {
  const items = dishes.filter(({ id }) => quantities[id] > 0)
  const total = items.reduce((sum, dish) => sum + quantities[dish.id] * dish.price, 0)

  return (
    <dialog ref={ref} className={styles.cart} aria-labelledby="cart-title">
      <div className={styles.heading}>
        <h2 id="cart-title">Корзина</h2>
        <button type="button" aria-label="Закрыть корзину" onClick={() => ref.current.close()}>×</button>
      </div>
      {items.map(({ id, title, image, price, alcoholic }) => (
        <div key={id} className={styles.row}>
          <img src={image} alt="" width="62" height="62" />
          <div className={styles.title}>
            <h3>{title}{alcoholic && ' 18+'}</h3>
            <span>{formatPrice(price)} за шт.</span>
          </div>
          <div className={styles.quantity}>
            <button type="button" aria-label={`Уменьшить — ${title}`}
              onClick={() => onChange(id, quantities[id] - 1)}>−</button>
            {quantities[id]}
            <button type="button" aria-label={`Увеличить — ${title}`}
              onClick={() => onChange(id, quantities[id] + 1)}>+</button>
          </div>
          <strong>{formatPrice(price * quantities[id])}</strong>
          <button className={styles.remove} type="button" aria-label={`Удалить — ${title}`}
            onClick={() => onChange(id, 0)} />
        </div>
      ))}
      <p className={styles.total} role="status">
        {items.length ? `Сумма блюд · ${formatPrice(total)}` : 'Корзина пока пуста'}
      </p>
      <a href="#catalog" onClick={() => ref.current.close()}>Вернуться в меню</a>
    </dialog>
  )
}
