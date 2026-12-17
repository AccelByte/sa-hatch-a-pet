import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const agsBaseUrl = env.VITE_AGS_BASE_URL

  return {
    plugins: [react()],
    // Static mirrors built under a subpath (GitHub Pages project site) set VITE_BASE_PATH.
    base: env.VITE_BASE_PATH || '/',
    ...(agsBaseUrl ? { server: {
      proxy: {
        '/ags-api': {
          target: agsBaseUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/ags-api/, ''),
        },
      },
    } } : {}),
  }
})
