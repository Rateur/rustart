// Every page of the site, drawn to HTML when it is built (vite.config.ts): the home page in each language, then the
// documentation, the legal notice and the missing page. Only the home page loads code afterwards, to come alive
// (main.tsx); the others are complete as they are.

import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'

import { copies, CopyContext, DOWNLOAD, REPO, SITE, type Lang } from './copy'
import { DocPage, DocsIndex } from './DocsPage'
import { docs } from './docs'
import { Home } from './Home'
import { Legal, Missing } from './Legal'

export type Page = {
  /** Its address, from the site's root. */
  path: string
  lang: Lang
  /** `home` comes with the opening and the code; the others are static. */
  kind: 'home' | 'static'
  head: string
  body: string
}

const LANGS: Lang[] = ['en', 'fr']

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

type Meta = { title: string; description: string; paths?: Record<Lang, string>; article?: boolean; data?: object; hidden?: boolean }

/** The page's own head: what search engines and link previews read. */
function head(lang: Lang, path: string, meta: Meta) {
  const t = copies[lang]
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}">`,
    meta.hidden ? '' : `<link rel="canonical" href="${SITE}${path}">`,
    ...(meta.paths ? [...LANGS.map((one) => `<link rel="alternate" hreflang="${one}" href="${SITE}${meta.paths![one]}">`), `<link rel="alternate" hreflang="x-default" href="${SITE}${meta.paths.en}">`] : []),
    meta.hidden ? '<meta name="robots" content="noindex">' : '',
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

export function pages(): Page[] {
  const all: Page[] = []
  const both = (pick: (lang: Lang) => string) => ({ en: pick('en'), fr: pick('fr') })
  for (const lang of LANGS) {
    const t = copies[lang]
    const other = copies[t.other.lang]
    all.push(page(lang, t.paths.home, { title: t.meta.title, description: t.meta.description, paths: both((one) => copies[one].paths.home), data: software(lang) }, <Home alternate={other.paths.home} />, 'home'))
    all.push(page(lang, t.paths.legal, { title: t.meta.legalTitle, description: t.meta.legalDescription, paths: both((one) => copies[one].paths.legal) }, <Legal alternate={other.paths.legal} />))
    const list = docs(lang)
    all.push(page(lang, t.paths.docs, { title: `${t.docs.title} · Rustart`, description: t.docs.description, paths: both((one) => copies[one].paths.docs) }, <DocsIndex docs={list} alternate={other.paths.docs} />))
    for (const doc of list) {
      const paths = both((one) => `${copies[one].paths.docs}${doc.slug}/`)
      all.push(page(lang, paths[lang], { title: `${doc.title} · Rustart`, description: doc.description, paths, article: true }, <DocPage docs={list} doc={doc} alternate={paths[t.other.lang]} />))
    }
  }
  all.push(page('en', '/404.html', { title: 'Nothing here · Rustart', description: copies.en.missing.text, hidden: true }, <Missing />))
  return all
}
