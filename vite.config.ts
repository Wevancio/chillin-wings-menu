import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, runnerImport, type HtmlTagDescriptor, type Plugin } from 'vite'

// GitHub Pages sirve el sitio en /chillin-wings-menu/; Vercel (que pone VERCEL=1 al construir) en la raíz.
const base = process.env.VERCEL ? '/' : '/chillin-wings-menu/'
const alias = { '@': path.resolve(import.meta.dirname, './src') }

// Para los buscadores: al construir, el menú ya va escrito en el HTML con los datos de las sucursales (src/previo.tsx).
// /v2/ es una versión vieja con precios fijos: se le pide a Google que no la muestre.
const buscadores: Plugin = {
  name: 'buscadores',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    async handler(html, { path: pagina }): Promise<{ html: string; tags: HtmlTagDescriptor[] }> {
      if (pagina.includes('v2/')) return { html, tags: [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }] }
      const { module } = await runnerImport<{ previo: () => Promise<{ menu: string; datos: string }> }>('/src/previo.tsx', { base, resolve: { alias } })
      const { menu, datos } = await module.previo()
      return {
        html: html.replace('<div id="root"></div>', () => `<div id="root"><div id="previo">${menu}</div></div>`),
        tags: [{ tag: 'script', attrs: { type: 'application/ld+json' }, children: datos, injectTo: 'head' }],
      }
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), buscadores],
  build: {
    rollupOptions: {
      input: { main: 'index.html', v2: 'v2/index.html' },
    },
  },
  resolve: { alias },
})
