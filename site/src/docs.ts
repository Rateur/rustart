// The documentation: one Markdown file per page and language in site/docs, turned into HTML when the site is built
// (pages.tsx). The order here is the sidebar's, and the previous and next links'.

import { Marked, type Tokens } from 'marked'

import { copies, type Lang } from './copy'
import { frenchMarkdown } from './french'

export const DOCS = [
  { slug: 'getting-started', group: 'start' },
  { slug: 'using', group: 'start' },
  { slug: 'playing', group: 'start' },
  { slug: 'settings', group: 'start' },
  { slug: 'stores', group: 'reference' },
  { slug: 'privacy', group: 'reference' },
  { slug: 'troubleshooting', group: 'reference' },
  { slug: 'contributing', group: 'contribute' },
  { slug: 'legal', group: 'about' },
] as const

export type Group = (typeof DOCS)[number]['group']

export type Doc = {
  slug: string
  group: Group
  title: string
  description: string
  /** The page's sections, for "On this page". */
  headings: { id: string; text: string }[]
  html: string
  /** Its source, for the "Edit this page" link. */
  file: string
  /** The day of its last commit, `YYYY-MM-DD`, when the history is there to say it. */
  updated?: string
}

const sources = import.meta.glob('../docs/*/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** An anchor from a heading's words, accents folded: "Démarrer avec Windows" → "demarrer-avec-windows". */
const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// The two kinds of callout, written as GitHub writes them: `> [!NOTE]` or `> [!WARNING]` on a quote's first line.
const CALLOUT = /^\[!(NOTE|WARNING)\]\n?/
const ICONS = {
  note: '<path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10ZM12 16v-4.5M12 8.01V8"/>',
  warning: '<path d="M10.25 4.2c.78-1.36 2.72-1.36 3.5 0l7.5 13.05c.77 1.35-.2 3.05-1.75 3.05h-15c-1.55 0-2.52-1.7-1.75-3.05ZM12 9.5v4M12 17.01V17"/>',
}

function render(markdown: string, lang: Lang) {
  const headings: Doc['headings'] = []
  const marked: Marked = new Marked({
    gfm: true,
    renderer: {
      // Each section heading links to itself, so a section can be shared.
      heading({ tokens, depth, text }: Tokens.Heading) {
        const id = slugify(text)
        if (depth === 2) headings.push({ id, text: text.replace(/[`*_]/g, '') })
        return `<h${depth} id="${id}"><a href="#${id}">${this.parser.parseInline(tokens)}</a></h${depth}>\n`
      },
      // Code keeps a button to copy it, drawn hidden: docs-live.ts shows it once it can work. The search skips it.
      code({ text, lang: language }: Tokens.Code) {
        const { copy, copied } = copies[lang].docs
        const code = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        return `<div class="code"><pre><code${language ? ` class="language-${language}"` : ''}>${code}</code></pre><button type="button" data-copy data-label="${copy}" data-copied="${copied}" aria-live="polite" data-pagefind-ignore hidden>${copy}</button></div>\n`
      },
      blockquote({ tokens, text }: Tokens.Blockquote) {
        const kind = CALLOUT.exec(text)?.[1].toLowerCase() as keyof typeof ICONS | undefined
        if (!kind) return `<blockquote>${this.parser.parse(tokens)}</blockquote>\n`
        const icon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[kind]}</svg>`
        const label = copies[lang].docs[kind]
        return `<div role="note" aria-label="${label}" class="callout" data-kind="${kind}"><p class="callout-title" data-pagefind-ignore>${icon}${label}</p>${this.parser.parse(marked.lexer(text.replace(CALLOUT, '')))}</div>\n`
      },
    },
  })
  const html = marked.parse(markdown, { async: false })
  // A wide table scrolls on its own instead of the page.
  return { html: html.replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, '</table></div>'), headings }
}

/** The front matter's title and description, then the body. */
function split(source: string, file: string) {
  const match = source.replace(/\r\n/g, '\n').match(/^---\ntitle: (.+)\ndescription: (.+)\n---\n([\s\S]*)$/)
  if (!match) throw new Error(`${file} needs a front matter with a title and a description`)
  return { title: match[1], description: match[2], body: match[3] }
}

/** A file's last commit, by day (vite.config.ts asks git), for "Last updated". */
export type Updated = (file: string) => string | undefined

export function docs(lang: Lang, updated: Updated = () => undefined): Doc[] {
  return DOCS.map(({ slug, group }) => {
    const file = `site/docs/${lang}/${slug}.md`
    const raw = sources[`../docs/${lang}/${slug}.md`]
    if (raw === undefined) throw new Error(`${file} is missing`)
    const source = lang === 'fr' ? frenchMarkdown(raw) : raw
    const { title, description, body } = split(source, file)
    return { slug, group, title, description, file, updated: updated(file), ...render(body, lang) }
  })
}
