import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createServer, defineConfig, type Plugin, type Rolldown, type ViteDevServer } from 'vite'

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

const git = (...args: string[]) => execFileSync('git', ['-C', fileURLToPath(new URL('..', import.meta.url)), ...args], { encoding: 'utf8' }).trim()

/** Each docs file's last commit, by day, for "Last updated", from one look at the history: newest first, so a file's
 * first day is its last change. None without git, nor in a shallow clone, where every file would date from its one
 * commit: the build needs the whole history for them. */
const lastCommits = (() => {
  const days = new Map<string, string>()
  try {
    if (git('rev-parse', '--is-shallow-repository') === 'true') return days
    let day = ''
    for (const line of git('log', '--format=%cs', '--name-only', '--', 'site/docs').split('\n')) {
      if (/^\d{4}-\d\d-\d\d$/.test(line)) day = line
      else if (line && !days.has(line)) days.set(line, day)
    }
  } catch {
    days.clear()
  }
  return days
})()
const lastCommit = (file: string) => lastCommits.get(file)

const load = async (server: ViteDevServer) => (await server.ssrLoadModule('/src/pages.tsx')) as typeof import('./src/pages')

// The docs' own code, a second way into the build: the search, the copy buttons, the header's glass (docs-live.ts).
const DOCS_LIVE = 'src/docs-live.ts'

/** One page from the template: its language, its head and its body; only the home page keeps the opening's parts. */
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
 * Every page is drawn to HTML from src/pages.tsx: in the build, each into its own file, with the sitemap, llms.txt
 * and the pages of the addresses that moved; in dev, the page asked for. Only the home page keeps the opening, and
 * the docs take their own code.
 */
function site(): Plugin {
  return {
    name: 'rustart-site',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { server, originalUrl = '/' }) {
        if (!server) return html
        const site = await load(server)
        const path = originalUrl.split(/[?#]/)[0]
        const moved = site.moved().find((one) => one.path === path)
        if (moved) return moved.html
        const pages = site.pages(lastCommit)
        const page = pages.find((one) => one.path === path) ?? pages.find((one) => one.path === '/404.html')!
        // main.tsx brings the styles in dev, on every page, and the rest on the home page only.
        return fill(page.kind === 'docs' ? html.replace('</body>', `<script type="module" src="/${DOCS_LIVE}"></script>\n</body>`) : html, page)
      },
    },
    async writeBundle({ dir = 'dist' }, bundle) {
      const server = await createServer({ configFile: false, root: fileURLToPath(new URL('.', import.meta.url)), plugins: [react()], resolve, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, fs: { allow: ['..'] } } })
      try {
        const site = await load(server)
        const pages = site.pages(lastCommit)
        const template = readFileSync(`${dir}/index.html`, 'utf8')
        // The other pages keep the stylesheet and drop the home page's code; the docs take their own instead.
        const statics = template.replace(/<script type="module"[^>]*><\/script>\n?/g, '').replace(/<link rel="modulepreload"[^>]*>\n?/g, '')
        const live = Object.values(bundle).find((chunk): chunk is Rolldown.OutputChunk => chunk.type === 'chunk' && !!chunk.facadeModuleId?.endsWith(DOCS_LIVE))!
        const templates = { home: template, docs: statics.replace('</head>', `<script type="module" crossorigin src="/${live.fileName}"></script>\n</head>`), static: statics }
        const write = (path: string, html: string) => {
          const out = `${dir}/${file(path)}`
          mkdirSync(dirname(out), { recursive: true })
          writeFileSync(out, html)
        }
        for (const page of pages) write(page.path, fill(templates[page.kind], page))
        for (const { path, html } of site.moved()) write(path, html)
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
  build: { rolldownOptions: { input: { index: 'index.html', docs: DOCS_LIVE } } },
})
