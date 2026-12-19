import { createApp } from './app.js'
import { openDatabase } from '../database/init.js'

const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)
const db = await openDatabase()
const server = createApp(db).listen(port, host, error => {
  if (error) {
    db.close()
    throw error
  }
  console.log(`YUMO API http://${host}:${server.address().port}/api`)
})
server.on('close', () => db.close())
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
