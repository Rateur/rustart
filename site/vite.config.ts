import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createServer, defineConfig, type Plugin, type ViteDevServer } from 'vite'

import { glassShaders } from '../vite.glass'
import type { Page } from './src/pages'

// The launcher's own code, read in place: the site draws with the app's glass and components.
const app = fileURLToPath(new URL('../src', import.meta.url))
const SITE = 'https://rustart.rateur.fr'

const resolve = {
  alias: { '@': app },
  // The app's files sit outside this folder: their imports must find this folder's copies, not a second React.
  dedupe: ['react', 'react-dom', '@ui-sdk/core', '@ui-sdk/react'],
}

const load = async (server: ViteDevServer) => (await server.ssrLoadModule('/src/pages.tsx')) as typeof import('./src/pages')

/** One page from the template: its language, its head and its body; a static page keeps none of the opening's parts. */
function fill(template: string, page: Page) {
  // React puts the preloads it finds (the first picture's) ahead of the page: they belong in the head.
  const preloads = page.body.match(/^(<link [^>]*\/>)*/)![0]
  const html = template
    .replace('{{lang}}', page.lang)
    .replace('{{page}}', page.kind)
    .replace('<!--head-->', () => page.head + preloads.replace(/<link ([^>]*)\/>/g, '\n<link $1>'))
    .replace('<!--app-->', () => page.body.slice(preloads.length))
  return page.kind === 'home' ? html.replace(/<!--\/?intro-->\n?/g, '') : html.replace(/<!--intro-->[\s\S]*?<!--\/intro-->\n?/g, '')
}

const file = (path: string) => (path.endsWith('/') ? `${path}index.html` : path).slice(1)

/** Where each page is, in each language, for search engines. */
const sitemap = (pages: Page[]) => {
  const urls = pages
    .filter((page) => page.head.includes('rel="canonical"'))
    .map((page) => {
      const alternates = [...page.head.matchAll(/<link rel="alternate" hreflang="([\w-]+)" href="([^"]+)">/g)]
        .map(([, lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
        .join('')
      return `<url><loc>${SITE}${page.path}</loc>${alternates}</url>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
}

/**
 * Every page is drawn to HTML from src/pages.tsx: in the build, each into its own file, with the sitemap and
 * llms.txt; in dev, the page asked for. Only the home page keeps the opening and the code.
 */
function site(): Plugin {
  return {
    name: 'rustart-site',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { server, originalUrl = '/' }) {
        if (!server) return html
        const pages = (await load(server)).pages()
        const path = originalUrl.split(/[?#]/)[0]
        return fill(html, pages.find((page) => page.path === path) ?? pages.find((page) => page.path === '/404.html')!)
      },
    },
    async writeBundle({ dir = 'dist' }) {
      const server = await createServer({ configFile: false, root: fileURLToPath(new URL('.', import.meta.url)), plugins: [react()], resolve, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, fs: { allow: ['..'] } } })
      try {
        const site = await load(server)
        const pages = site.pages()
        const template = readFileSync(`${dir}/index.html`, 'utf8')
        // The static pages are complete as drawn: they keep the stylesheet and drop the code.
        const statics = template.replace(/<script type="module"[^>]*><\/script>\n?/g, '').replace(/<link rel="modulepreload"[^>]*>\n?/g, '')
        for (const page of pages) {
          const out = `${dir}/${file(page.path)}`
          mkdirSync(dirname(out), { recursive: true })
          writeFileSync(out, fill(page.kind === 'home' ? template : statics, page))
        }
        writeFileSync(`${dir}/sitemap.xml`, sitemap(pages))
        writeFileSync(`${dir}/llms.txt`, site.llms())
      } finally {
        await server.close()
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), site(), glassShaders(app)],
  resolve,
  server: { fs: { allow: ['..'] } },
})
