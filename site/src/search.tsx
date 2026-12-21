// The docs' search, over the page (docs-live.ts opens it). It reads Pagefind's index of the docs, built after the site
// (`pagefind --site dist`), in the page's own language: Pagefind picks it from <html lang>. Results come as the words
// are typed, each section on a line of its own with the words found marked; the arrows move through them, Enter opens
// one, Escape closes. Without the index (the dev server has none), it says so.

import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { copies, CopyContext, useCopy } from './copy'

/** What Pagefind's script gives, of what is read here (pagefind.app/docs/api). */
type Section = { title: string; url: string; excerpt: string }
type Found = { url: string; meta: { title: string }; excerpt: string; sub_results: Section[] }
type Pagefind = {
  options(options: { excerptLength: number }): Promise<void>
  /** Null when a newer search has replaced this one. */
  debouncedSearch(term: string, options?: object, wait?: number): Promise<{ results: { data(): Promise<Found> }[] } | null>
}

// Out of the build's reach: Pagefind writes it next to the pages once they are built.
const PAGEFIND = '/pagefind/pagefind.js'
let pagefind: Promise<Pagefind> | undefined
const loadPagefind = () =>
  (pagefind ??= (import(/* @vite-ignore */ PAGEFIND) as Promise<Pagefind>).then(async (module) => {
    await module.options({ excerptLength: 18 })
    return module
  }))

type Row = { url: string; page: string; section?: string; excerpt: string }

/** A page's best sections, each a line; the page itself when nothing below a title matched. */
const rowsOf = (found: Found): Row[] =>
  (found.sub_results.length ? found.sub_results.slice(0, 3) : [{ title: found.meta.title, url: found.url, excerpt: found.excerpt }]).map((section) => ({
    url: section.url,
    page: found.meta.title,
    section: section.title === found.meta.title ? undefined : section.title,
    excerpt: section.excerpt,
  }))

function Search({ dialog }: { dialog: HTMLDialogElement }) {
  const t = useCopy().docs.search
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<{ count: number; rows: Row[] } | 'failed'>()
  const [active, setActive] = useState(0)
  const term = query.trim()

  useEffect(() => {
    if (!term) {
      setFound(undefined)
      return
    }
    let current = true
    loadPagefind()
      .then((index) => index.debouncedSearch(term, {}, 120))
      .then(async (search) => {
        if (!search || !current) return
        const pages = await Promise.all(search.results.slice(0, 6).map((result) => result.data()))
        if (!current) return
        setFound({ count: search.results.length, rows: pages.flatMap(rowsOf) })
        setActive(0)
      })
      .catch(() => current && setFound('failed'))
    return () => void (current = false)
  }, [term])

  const rows = found && found !== 'failed' ? found.rows : []
  // A body, not an expression: whatever scrollIntoView returns must not be taken for the effect's cleanup.
  useEffect(() => {
    document.getElementById(`found-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (row: Row) => {
    dialog.close()
    location.href = row.url
  }
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step && rows.length) {
      event.preventDefault()
      setActive((active + step + rows.length) % rows.length)
    }
    if (event.key === 'Enter' && rows[active]) go(rows[active])
  }

  return (
    <div className="search-panel">
      <div className="flex items-center gap-3 border-b border-white/10 px-5">
        <HugeiconsIcon icon={Search01Icon} aria-hidden className="size-5 shrink-0 text-soft" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={keys}
          placeholder={t.placeholder}
          aria-label={t.label}
          role="combobox"
          aria-expanded={rows.length > 0}
          aria-controls="found"
          aria-autocomplete="list"
          aria-activedescendant={rows.length ? `found-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-16 min-w-0 flex-1 bg-transparent text-[18px] outline-none placeholder:text-soft"
        />
        <button type="button" onClick={() => dialog.close()} aria-label={t.close} className="search-close">
          <kbd className="hidden lg:inline">Esc</kbd>
          <HugeiconsIcon icon={Cancel01Icon} aria-hidden className="size-5 lg:hidden" />
        </button>
      </div>
      <p role="status" className="px-5 pt-3 text-[14px] text-soft empty:hidden">
        {found === 'failed' ? t.failed : found && (found.count ? t.results(found.count) : t.none(term))}
      </p>
      <ul id="found" role="listbox" aria-label={t.label} className="search-found">
        {rows.map((row, i) => (
          <li key={row.url} role="presentation">
            <a
              id={`found-${i}`}
              href={row.url}
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              onMouseMove={() => setActive(i)}
              onClick={() => dialog.close()}
              className="search-row"
            >
              <span className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1 font-semibold">
                  {row.page}
                  {row.section && <span className="text-soft"> · {row.section}</span>}
                </span>
                <span aria-hidden className="search-go">{t.go} ↵</span>
              </span>
              {/* Pagefind's own excerpt of the docs' text, its words found in <mark>. */}
              <span className="mt-1 line-clamp-2 block text-small text-soft" dangerouslySetInnerHTML={{ __html: row.excerpt }} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

let dialog: HTMLDialogElement | undefined
/** Where the focus was when the search opened: it goes back there as it closes. */
let from: Element | null = null

/** Opens the search, drawn the first time; it keeps its words and results when it opens again. */
export function openSearch() {
  if (!dialog) {
    dialog = document.createElement('dialog')
    dialog.className = 'search'
    // A press on the dimmed page around it closes it, as Escape does.
    dialog.addEventListener('click', (event) => event.target === dialog && dialog.close())
    // Opened from a shortcut, the focus was nowhere: it lands on the search button the page shows.
    dialog.addEventListener('close', () => {
      const back = from instanceof HTMLElement && from !== document.body ? from : [...document.querySelectorAll<HTMLElement>('[data-search]')].find((button) => button.offsetParent)
      back?.focus()
    })
    document.body.append(dialog)
    const t = copies[document.documentElement.lang === 'fr' ? 'fr' : 'en']
    // Drawn at once, so the field is there to take the focus as the dialog opens.
    flushSync(() =>
      createRoot(dialog!).render(
        <CopyContext value={t}>
          <Search dialog={dialog!} />
        </CopyContext>,
      ),
    )
  }
  if (!dialog.open) {
    from = document.activeElement
    dialog.showModal()
  }
  dialog.querySelector('input')!.select()
}
