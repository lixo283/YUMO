import { useState } from 'react'
import { Banner, Dialog, Feedback, Icon } from '../../components/Workspace/Workspace'
import s from '../../components/Workspace/Workspace.module.css'
import useList from '../../hooks/useList'
import { formatPrice, getInventory, photoNames, photoUrl, removeDish, saveDish } from '../../services/menu'
import { categories, validImage } from '../../services/orderRules'
import styles from './ProductsPage.module.css'

function ProductForm({ dish, save, pending }) {
  const [image, setImage] = useState(dish.image_url ?? '')
  const [failed, setFailed] = useState(false)
  const [category, setCategory] = useState(dish.category ?? categories[0])
  const [error, setError] = useState('')
  const drinks = category === 'Напитки'

  function changeImage(value) {
    setImage(value)
    setFailed(false)
  }

  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = fields.get('title').trim()
    const description = fields.get('description').trim()
    if (!title || !description) return setError('Заполните название и описание.')
    if (!validImage(image) || failed || (!photoNames.includes(image) && !image.includes('://'))) {
      return setError('Выберите фото из меню или укажите рабочую ссылку на изображение.')
    }
    setError('')
    save({
      title, description, price: Number(fields.get('price')), weight: fields.get('weight').trim(), category,
      image_url: image, is_active: fields.has('active'), isNew: fields.has('new'), isPopular: fields.has('popular'),
      alcoholic: drinks && fields.has('alcoholic'), signature: drinks && fields.has('signature'),
    })
  }

  return (
    <form className={s.form} onSubmit={submit}>
      <label className={s.label}>Название
        <input required className={s.control} name="title" defaultValue={dish.title} maxLength={80} />
      </label>
      <label className={s.label}>Описание
        <textarea required className={s.control} rows={2} name="description" defaultValue={dish.description} maxLength={600} />
      </label>
      <div className={styles.fields}>
        <label className={s.label}>Цена, ₽
          <input required className={s.control} name="price" type="number" step=".01" min=".01" max="1000000" defaultValue={dish.price} />
        </label>
        <label className={s.label}>Порция
          <input className={s.control} name="weight" placeholder="250 г" defaultValue={dish.weight} maxLength={24} />
        </label>
        <label className={s.label}>Категория
          <select className={s.control} value={category} onChange={event => setCategory(event.target.value)}>
            {categories.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
      </div>
      <div className={styles.image}>
        {image && !failed && validImage(image) ? <img src={photoUrl(image)} alt="Предпросмотр" width="100" height="100"
          referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <Icon name="image-plus" />}
        <div>
          <label className={s.label}>Фото из меню
            <select className={s.control} value={photoNames.includes(image) ? image : ''} onChange={event => changeImage(event.target.value)}>
              <option value="">Выбрать фото</option>
              {photoNames.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <input aria-label="Ссылка на изображение" placeholder="Или ссылка https://…" className={s.control}
            value={photoNames.includes(image) ? '' : image} type="text" maxLength={2048} onChange={event => changeImage(event.target.value.trim())} />
        </div>
      </div>
      <div className={styles.checks}>
        <label><input type="checkbox" name="active" defaultChecked={dish.is_active ?? true} />В наличии</label>
        <label><input type="checkbox" name="new" defaultChecked={dish.isNew} />Новинка</label>
        <label><input type="checkbox" name="popular" defaultChecked={dish.isPopular} />Популярное</label>
        {drinks && <>
          <label><input type="checkbox" name="alcoholic" defaultChecked={dish.alcoholic} />Алкоголь 18+</label>
          <label><input type="checkbox" name="signature" defaultChecked={dish.signature} />Авторский</label>
        </>}
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      <button type="submit" className={s.primary} disabled={pending}>
        {pending ? 'Сохраняем…' : dish.id ? 'Сохранить изменения' : 'Добавить товар'}
      </button>
    </form>
  )
}

export default function ProductsPage() {
  const { items, error, refresh } = useList(getInventory)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [editor, setEditor] = useState(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState('')
  const dishes = items?.filter(dish => dish.title.toLowerCase().includes(query.toLowerCase().trim()) &&
    (filter === 'all' || dish.is_active === (filter === 'active')))

  function open(dish, deleting = false) {
    setEditor({ dish, deleting })
    setNotice('')
    setFailure('')
  }

  async function submit(fields) {
    if (pending) return
    const { dish, deleting } = editor
    setPending(true)
    setFailure('')
    try {
      if (deleting) await removeDish(dish.id)
      else await saveDish(dish.id, fields)
      setNotice(deleting ? 'Товар удалён' : dish.id ? 'Изменения сохранены' : 'Товар добавлен')
      setEditor(null)
      if (!dish.id) {
        setFilter('all')
        setQuery('')
      }
      refresh()
    } catch (error) {
      setFailure(error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Banner title="Товары" accent="меню">
        {items && <p>В продаже · {items.filter(dish => dish.is_active).length} из {items.length}</p>}
      </Banner>
      <div className={styles.toolbar}>
        <input className={s.control} type="search" placeholder="Найти товар" aria-label="Найти товар" value={query} onChange={event => setQuery(event.target.value)} />
        <select className={s.control} value={filter} aria-label="Наличие" onChange={event => setFilter(event.target.value)}>
          <option value="all">Все товары</option><option value="active">В наличии</option><option value="hidden">Скрыты</option>
        </select>
        <button type="button" className={s.primary} onClick={() => open({})}><Icon name="plus" />Добавить товар</button>
      </div>
      {notice && <p role="status" className={s.notice}>{notice}</p>}
      {(!items || error) && <Feedback error={error} refresh={refresh} />}
      {dishes?.length === 0 && <p className={s.feedback} role="status">Таких товаров нет</p>}
      <div className={styles.products}>
        {dishes?.map(dish => (
          <article key={dish.id} className={styles.product}>
            <img src={dish.image} loading="lazy" alt="" width="90" height="78" />
            <div><h2>{dish.title}{dish.alcoholic && ' 18+'}</h2><p className={s.muted}>{dish.category} {dish.weight && '· ' + dish.weight}</p></div>
            <strong>{formatPrice(dish.price)}</strong>
            <span data-active={dish.is_active}>{dish.is_active ? 'В наличии' : 'Нет в наличии'}</span>
            <div className={s.actions}>
              <button type="button" className={s.iconButton} aria-label={`Изменить — ${dish.title}`} onClick={() => open(dish)}><Icon name="pencil-line" /></button>
              <button type="button" className={s.iconButton} aria-label={`Удалить — ${dish.title}`} onClick={() => open(dish, true)}><Icon name="trash2" /></button>
            </div>
          </article>
        ))}
      </div>
      {editor && (
        <Dialog title={editor.deleting ? 'Удалить товар?' : editor.dish.id ? 'Изменить товар' : 'Новый товар'}
          onClose={() => setEditor(null)} busy={pending}>
          {failure && <p role="alert" className={s.error}>{failure}</p>}
          {editor.deleting ? <div className={s.form}>
            <p>«{editor.dish.title}» исчезнет из меню. В оформленных заказах товар сохранится.</p>
            <div className={s.actions}>
              <button type="button" className={s.secondary} disabled={pending} onClick={() => setEditor(null)}>Оставить</button>
              <button type="button" className={s.danger} disabled={pending} onClick={() => submit()}>Удалить</button>
            </div>
          </div> : <ProductForm dish={editor.dish} pending={pending} save={submit} />}
        </Dialog>
      )}
    </>
  )
}
