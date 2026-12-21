// The documentation: one Markdown file per page and language in site/docs, turned into HTML when the site is built
// (pages.tsx), so the pages ship no code. The order here is the sidebar's, and the previous and next links'.

import { Marked, type Tokens } from 'marked'

import type { Lang } from './copy'

export const DOCS = [
  { slug: 'getting-started', group: 'start' },
  { slug: 'using', group: 'start' },
  { slug: 'playing', group: 'start' },
  { slug: 'settings', group: 'start' },
  { slug: 'stores', group: 'reference' },
  { slug: 'privacy', group: 'reference' },
  { slug: 'troubleshooting', group: 'reference' },
  { slug: 'contributing', group: 'contribute' },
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

function render(markdown: string) {
  const headings: Doc['headings'] = []
  const marked = new Marked({
    gfm: true,
    renderer: {
      // Each section heading links to itself, so a section can be shared.
      heading({ tokens, depth, text }: Tokens.Heading) {
        const id = slugify(text)
        if (depth === 2) headings.push({ id, text: text.replace(/[`*_]/g, '') })
        return `<h${depth} id="${id}"><a href="#${id}">${this.parser.parseInline(tokens)}</a></h${depth}>\n`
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

export function docs(lang: Lang): Doc[] {
  return DOCS.map(({ slug, group }) => {
    const file = `site/docs/${lang}/${slug}.md`
    const source = sources[`../docs/${lang}/${slug}.md`]
    if (source === undefined) throw new Error(`${file} is missing`)
    const { title, description, body } = split(source, file)
    return { slug, group, title, description, file, ...render(body) }
  })
}
