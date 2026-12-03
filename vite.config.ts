import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  // Vercel names the live address while building; link previews need the picture's full address.
  const host = loadEnv(mode, '.', 'VERCEL_').VERCEL_PROJECT_PRODUCTION_URL
  return {
    plugins: [react(), { name: 'preview-picture', transformIndexHtml: (html) => (host ? html.replace('content="/og.jpg"', `content="https://${host}/og.jpg"`) : html) }],
    server: { port: 5183 },
    build: { chunkSizeWarningLimit: 900 },
  }
})
