// Every page of the site, drawn to HTML when it is built (vite.config.ts): the home page in each language, then the
// documentation, its legal notice among it, and the missing page. The home page loads its code to come alive
// (main.tsx), the docs a little of their own (docs-live.ts); the missing page is complete as it is.

import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'

import { copies, CopyContext, DOWNLOAD, REPO, SITE, type Lang } from './copy'
import { DocPage, DocsIndex } from './DocsPage'
import { docs, type Updated } from './docs'
import { Home } from './Home'
import { Missing } from './Missing'

export type Page = {
  /** Its address, from the site's root. */
  path: string
  lang: Lang
  /** `home` comes with the opening and its code, `docs` with the docs' own; a `static` page has none. */
  kind: 'home' | 'docs' | 'static'
  head: string
  body: string
}

const LANGS: Lang[] = ['en', 'fr']

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** `missing`: the page GitHub Pages answers any unknown address with, under a 404 status that keeps it out of search
 * engines by itself: it has no address of its own to name. */
type Meta = { title: string; description: string; paths?: Record<Lang, string>; article?: boolean; data?: object; missing?: boolean }

/** The page's own head: what search engines and link previews read. */
function head(lang: Lang, path: string, meta: Meta) {
  const t = copies[lang]
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}">`,
    // The missing page answers 200 at its own address, /404.html: only its 404 elsewhere keeps it out of search engines.
    meta.missing ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path}">`,
    ...(meta.paths ? [...LANGS.map((one) => `<link rel="alternate" hreflang="${one}" href="${SITE}${meta.paths![one]}">`), `<link rel="alternate" hreflang="x-default" href="${SITE}${meta.paths.en}">`] : []),
    `<meta property="og:type" content="${meta.article ? 'article' : 'website'}">`,
    '<meta property="og:site_name" content="Rustart">',
    `<meta property="og:locale" content="${t.locale}">`,
    `<meta property="og:url" content="${SITE}${path}">`,
    `<meta property="og:title" content="${escape(meta.title)}">`,
    `<meta property="og:description" content="${escape(meta.description)}">`,
    `<meta property="og:image" content="${SITE}/og.png">`,
    '<meta property="og:image:width" content="1280">',
    '<meta property="og:image:height" content="640">',
    `<meta property="og:image:alt" content="${escape(t.meta.logo)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    // `<` escaped so the data can never close its script.
    meta.data ? `<script type="application/ld+json">${JSON.stringify(meta.data).replace(/</g, '\\u003c')}</script>` : '',
  ]
  return tags.filter(Boolean).join('\n')
}

function page(lang: Lang, path: string, meta: Meta, content: ReactNode, kind: Page['kind'] = 'static'): Page {
  return { path, lang, kind, head: head(lang, path, meta), body: renderToString(<CopyContext value={copies[lang]}>{content}</CopyContext>) }
}

/** What search engines read about Rustart itself (schema.org). */
const software = (lang: Lang) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Rustart',
  description: copies[lang].meta.description,
  url: `${SITE}${copies[lang].paths.home}`,
  inLanguage: lang,
  applicationCategory: 'GameApplication',
  operatingSystem: 'Windows 10, Windows 11',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  isAccessibleForFree: true,
  license: 'https://opensource.org/licenses/MIT',
  downloadUrl: DOWNLOAD,
  installUrl: DOWNLOAD,
  image: `${SITE}/og.png`,
  sameAs: REPO,
  author: { '@type': 'Person', name: 'Rateur', url: 'https://github.com/Rateur' },
})

/** Where a docs page sits, for search results: the site, the docs, the page. */
const trail = (lang: Lang, steps: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Rustart', copies[lang].paths.home] as const, ...steps].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
})

export function pages(updated?: Updated): Page[] {
  const all: Page[] = []
  const both = (pick: (lang: Lang) => string) => ({ en: pick('en'), fr: pick('fr') })
  for (const lang of LANGS) {
    const t = copies[lang]
    const other = copies[t.other.lang]
    all.push(page(lang, t.paths.home, { title: t.meta.title, description: t.meta.description, paths: both((one) => copies[one].paths.home), data: software(lang) }, <Home alternate={other.paths.home} />, 'home'))
    const list = docs(lang, updated)
    all.push(page(lang, t.paths.docs, { title: `${t.docs.title} · Rustart`, description: t.docs.description, paths: both((one) => copies[one].paths.docs), data: trail(lang, [[t.docs.title, t.paths.docs]]) }, <DocsIndex docs={list} alternate={other.paths.docs} />, 'docs'))
    for (const doc of list) {
      const paths = both((one) => `${copies[one].paths.docs}${doc.slug}/`)
      const data = trail(lang, [[t.docs.title, t.paths.docs], [doc.title, paths[lang]]])
      all.push(page(lang, paths[lang], { title: `${doc.title} · Rustart`, description: doc.description, paths, article: true, data }, <DocPage docs={list} doc={doc} alternate={paths[t.other.lang]} />, 'docs'))
    }
  }
  all.push(page('en', '/404.html', { title: 'Nothing here · Rustart', description: copies.en.missing.text, missing: true }, <Missing />))
  return all
}

/** Addresses the site had before: each is now a page that sends on to where its content went, so no link to it
 * breaks, and tells search engines the new address. */
export function moved() {
  return (
    [
      ['/legal/', 'en'],
      ['/fr/mentions-legales/', 'fr'],
    ] as const
  ).map(([path, lang]) => {
    const to = `${copies[lang].paths.docs}legal/`
    const html = ['<!doctype html>', `<html lang="${lang}">`, '<meta charset="utf-8">', `<title>${escape(copies[lang].footer.legal)} · Rustart</title>`, `<link rel="canonical" href="${SITE}${to}">`, `<meta http-equiv="refresh" content="0; url=${to}">`, `<p><a href="${to}">${SITE}${to}</a></p>`, '']
    return { path, html: html.join('\n') }
  })
}

/** Where each page is, in each language, for search engines. */
export function sitemap(pages: Page[]) {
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

/** The site in a few lines for language models (llmstxt.org): what Rustart is, where to get it, the docs. */
export function llms() {
  const t = copies.en
  const list = docs('en').map((doc) => `- [${doc.title}](${SITE}${t.paths.docs}${doc.slug}/): ${doc.description}`)
  return ['# Rustart', '', `> ${t.meta.description}`, '', `- [${t.get}](${DOWNLOAD})`, `- [Source code, MIT licence](${REPO})`, '', '## Docs', '', ...list, ''].join('\n')
}
