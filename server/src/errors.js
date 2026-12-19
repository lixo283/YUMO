export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

export function validate(errors) {
  const entries = Object.entries(errors)
  if (entries.length) {
    const fields = Object.fromEntries(entries.map(([name, text]) => [name, [text]]))
    throw new ApiError(422, 'Validation error', fields)
  }
}

export function missing() {
  throw new ApiError(404, 'Not found')
}

export function forbidden() {
  throw new ApiError(403, 'Forbidden for you')
}

export function conflict() {
  throw new ApiError(409, 'Действие недоступно для текущего статуса заказа. Обновите список.')
}

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof ApiError) {
    const { status, message, fields } = error
    if (fields) return res.status(status).json({ error: { code: status, message, errors: fields } })
    if (status === 404) return res.status(status).json({ message, code: status })
    return res.status(status).json({ message })
  }
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' })
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large' })
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported media type' })
  if (error instanceof URIError) return res.status(400).json({ message: 'Invalid URL' })
  console.error(error.message)
  res.status(500).json({ message: 'Internal server error' })
}
