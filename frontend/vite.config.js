import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

async function attachAuth(server) {
  const { createAuthApi } = await import('./dev/authApi.js')
  const api = createAuthApi(process.env.YUMO_AUTH_DB)
  await api.seedDemoAccounts()
  server.middlewares.use(api.handle)
  server.httpServer?.once('close', api.close)
}

export default defineConfig(({ mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [
      react(),
      !VITE_API_URL && {
        name: 'yumo-local-auth',
        configureServer: attachAuth,
        configurePreviewServer: attachAuth,
      },
    ],
  }
})
