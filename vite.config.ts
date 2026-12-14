import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages sirve el sitio en /chillin-wings-menu/; Vercel (que pone VERCEL=1 al construir) en la raíz.
const vercel = process.env.VERCEL
// La vista previa al compartir (og:url, og:image en index.html) necesita la dirección completa del sitio publicado.
const GH = 'https://wevancio.github.io/chillin-wings-menu/'
const sitio = vercel && process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/` : GH

// https://vite.dev/config/
export default defineConfig({
  base: vercel ? '/' : '/chillin-wings-menu/',
  plugins: [react(), tailwindcss(), { name: 'sitio', transformIndexHtml: (html) => html.replaceAll(GH, sitio) }],
  build: {
    rollupOptions: {
      input: { main: 'index.html', v2: 'v2/index.html' },
    },
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
})
