import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createServer, defineConfig, type Plugin, type ViteDevServer } from 'vite'

import type { Page } from './src/pages'

// The launcher's own code, read in place: the site draws with the app's glass and components.
const app = fileURLToPath(new URL('../src', import.meta.url))
const SITE = 'https://rustart.rateur.fr'

const resolve = {
  alias: { '@': app },
  // The app's files sit outside this folder: their imports must find this folder's copies, not a second React.
  dedupe: ['react', 'react-dom', '@ui-sdk/core', '@ui-sdk/react'],
}

const load = async (server: ViteDevServer) => ((await server.ssrLoadModule('/src/pages.tsx')) as typeof import('./src/pages')).pages()

/** One page from the template: its language, its head and its body; a static page keeps none of the opening's parts. */
function fill(template: string, page: Page, extraHead = '') {
  // React puts the preloads it finds (the first picture's) ahead of the page: they belong in the head.
  const preloads = page.body.match(/^(<link [^>]*\/>)*/)![0]
  const html = template
    .replace('{{lang}}', page.lang)
    .replace('{{page}}', page.kind)
    .replace('<!--head-->', () => page.head + extraHead + preloads.replace(/<link ([^>]*)\/>/g, '\n<link $1>'))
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
 * Every page is drawn to HTML from src/pages.tsx: in the build, each into its own file, with the sitemap; in dev, the
 * page asked for. Only the home page keeps the opening and the code.
 */
function site(): Plugin {
  return {
    name: 'rustart-site',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { server, originalUrl = '/' }) {
        if (!server) return html
        const pages = await load(server)
        const path = originalUrl.split(/[?#]/)[0]
        return fill(html, pages.find((page) => page.path === path) ?? pages.find((page) => page.path === '/404.html')!)
      },
    },
    async writeBundle({ dir = 'dist' }, bundle) {
      const server = await createServer({ configFile: false, root: fileURLToPath(new URL('.', import.meta.url)), plugins: [react()], resolve, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, fs: { allow: ['..'] } } })
      try {
        const pages = await load(server)
        const template = readFileSync(`${dir}/index.html`, 'utf8')
        // The text faces' Latin files, asked for at once rather than once the stylesheet is read.
        const fonts = Object.keys(bundle)
          .filter((name) => /(hubot|mona)-sans-latin-standard-normal-[\w-]+\.woff2$/.test(name))
          .map((name) => `\n<link rel="preload" href="/${name}" as="font" type="font/woff2" crossorigin>`)
          .join('')
        // The static pages are complete as drawn: they keep the stylesheet and drop the code.
        const statics = template.replace(/<script type="module"[^>]*><\/script>\n?/g, '').replace(/<link rel="modulepreload"[^>]*>\n?/g, '')
        for (const page of pages) {
          const out = `${dir}/${file(page.path)}`
          mkdirSync(dirname(out), { recursive: true })
          writeFileSync(out, fill(page.kind === 'home' ? template : statics, page, fonts))
        }
        writeFileSync(`${dir}/sitemap.xml`, sitemap(pages))
      } finally {
        await server.close()
      }
    },
  }
}

/** The glass's GLSL, read from the library as it is, for src/warm.ts to compile ahead of it. */
function glassShaders(): Plugin {
  const id = 'virtual:glass-shaders'
  const read = (file: string, names: string[]) => {
    const source = readFileSync(`${app}/components/liquid-glass/${file}`, 'utf8')
    return Object.fromEntries(names.map((name) => [name.toLowerCase(), source.match(new RegExp(`const ${name} = \`([^\`]*)\``))?.[1] ?? '']))
  }
  return {
    name: 'rustart-glass-shaders',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load(source) {
      if (source !== `\0${id}`) return
      const shaders = { engine: read('engine.ts', ['VERTEX', 'FRAGMENT', 'MIX']), controls: read('controls/glass/runtime.ts', ['VERTEX', 'FRAGMENT']) }
      if (Object.values(shaders).some((program) => Object.values(program).some((glsl) => !glsl))) this.warn('A glass shader was not found: the page will wait for it to compile.')
      return `export default ${JSON.stringify(shaders)}`
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), site(), glassShaders()],
  resolve,
  server: { fs: { allow: ['..'] } },
})
