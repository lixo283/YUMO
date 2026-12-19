const emailPattern = /^[\p{L}\d!#$%&'*+/=?^_`{|}~-]+(?:\.[\p{L}\d!#$%&'*+/=?^_`{|}~-]+)*@(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}]{2,}$/u

export function normalizeCredentials(fields) {
  const clean = (value) => typeof value === 'string' ? value.trim() : ''
  return {
    name: clean(fields.name),
    email: clean(fields.email).toLowerCase(),
    phone: clean(fields.phone),
    password: typeof fields.password === 'string' ? fields.password : '',
  }
}

export function validateCredentials({ name, email, phone, password }, registering) {
  const errors = {}

  if (registering) {
    if (!name) errors.name = 'Введите имя'
    else if (!/^\p{Lu}/u.test(name)) errors.name = 'Начните имя с заглавной буквы'
  }

  if (!email) errors.email = 'Введите электронную почту'
  else if (!emailPattern.test(email)) {
    errors.email = 'Проверьте адрес электронной почты'
  }

  if (registering) {
    if (!phone) errors.phone = 'Введите номер телефона'
    else if (!/^\+7 \d{3} \d{3}-\d{2}-\d{2}$/.test(phone)) {
      errors.phone = 'Укажите номер в формате +7 900 000-00-00'
    }
  }

  if (!password) errors.password = 'Введите пароль'
  else if (registering && (!/\p{Lu}/u.test(password) || !/\p{Ll}/u.test(password) || !/\d/.test(password))) {
    errors.password = 'Нужны заглавная и строчная буквы и цифра'
  }

  return errors
}
