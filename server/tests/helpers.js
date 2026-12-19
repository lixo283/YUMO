import { once } from 'node:events'
import { createApp } from '../src/app.js'
import { openDatabase } from '../database/init.js'

export async function startServer(t, { filename = ':memory:', demo = false, legacy = null } = {}) {
  const db = await openDatabase({ filename, demo, legacy })
  const server = createApp(db).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    db.close()
  })
  return { db, url: `http://127.0.0.1:${server.address().port}/api/` }
}
