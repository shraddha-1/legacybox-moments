import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

// GitHub Pages serves a project site from /<repo>/. The deploy workflow sets BASE_PATH; locally it is '/'.
const base = process.env.BASE_PATH ?? '/'

/**
 * Pages has no server routing, so opening /tape/1 directly would 404. This emits a 404.html that
 * bounces the visitor to the app's index with the path in the query; index.html puts it back.
 * (The well-known spa-github-pages approach.)
 */
const spaFallback = () => ({
  name: 'spa-404-fallback',
  generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
    const source = `<!doctype html><html><head><meta charset="utf-8"><title>Legacybox moments</title><script>
var base = ${JSON.stringify(base)}, l = window.location
var path = l.pathname.slice(base.length - 1)
l.replace(l.origin + base + '?/' + path.replace(/&/g, '~and~') + (l.search ? '&' + l.search.slice(1).replace(/&/g, '~and~') : '') + l.hash)
</script></head><body></body></html>`
    this.emitFile({ type: 'asset', fileName: '404.html', source })
  },
})

// https://vite.dev/config/
export default defineConfig({
  base,
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss(), spaFallback()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
