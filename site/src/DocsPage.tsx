// The documentation's pages: the sidebar, the page, its sections and the way on. Static: they ship no code.

import type { ReactNode } from 'react'

import { REPO, useCopy } from './copy'
import type { Doc, Group } from './docs'
import { ArrowIcon, Footer, Header } from './frame'

const GROUPS: Group[] = ['start', 'reference', 'contribute']

function Sidebar({ docs, current }: { docs: Doc[]; current?: string }) {
  const t = useCopy()
  return (
    <div className="grid gap-7">
      <a href={t.paths.docs} aria-current={current ? undefined : 'page'} className={`side-link font-semibold ${current ? '' : 'is-current'}`}>{t.docs.title}</a>
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-2 px-3 text-[15px] text-soft">{t.docs.groups[group]}</p>
          <ul className="grid gap-0.5">
            {docs.filter((doc) => doc.group === group).map((doc) => (
              <li key={doc.slug}>
                <a href={`${t.paths.docs}${doc.slug}/`} aria-current={doc.slug === current ? 'page' : undefined} className={`side-link ${doc.slug === current ? 'is-current' : ''}`}>
                  {doc.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Header, sidebar (a disclosure on a phone), the page, then the footer. */
function Frame({ docs, current, alternate, children, aside }: { docs: Doc[]; current?: string; alternate: string; children: ReactNode; aside?: ReactNode }) {
  const t = useCopy()
  return (
    <>
      <Header where={{ current: 'docs', alternate }} />
      <div className="grid gap-x-[clamp(32px,4vw,72px)] px-(--margin) pt-[clamp(16px,3vw,48px)] lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,46rem)_200px]">
        {/* On a phone, the contents stay one tap away under the header. */}
        <nav aria-label={t.docs.title} className="sticky top-[76px] z-20 -mx-(--margin) mb-8 bg-ink px-(--margin) pb-3 lg:static lg:m-0 lg:bg-transparent lg:p-0">
          <details className="rounded-[18px] bg-step lg:hidden">
            <summary className="cursor-pointer px-5 py-4 font-semibold">{t.docs.contents}</summary>
            <div className="max-h-[60svh] overflow-y-auto px-2 pb-4">
              <Sidebar docs={docs} current={current} />
            </div>
          </details>
          <div className="sticky top-[100px] hidden lg:block">
            <Sidebar docs={docs} current={current} />
          </div>
        </nav>
        <main id="main" className="min-w-0 pb-[clamp(64px,8vw,120px)]">{children}</main>
        {aside && <aside className="hidden xl:block">{aside}</aside>}
      </div>
      <Footer />
    </>
  )
}

const title = 'text-[clamp(40px,5vw,72px)] leading-[0.98] font-bold tracking-[-0.04em]'

export function DocsIndex({ docs, alternate }: { docs: Doc[]; alternate: string }) {
  const t = useCopy()
  return (
    <Frame docs={docs} alternate={alternate}>
      <h1 className={title}>{t.docs.title}</h1>
      <p className="mt-5 max-w-[46ch] text-[clamp(20px,1.7vw,24px)] leading-[1.4]">{t.docs.lead}</p>
      {GROUPS.map((group) => (
        <section key={group} aria-labelledby={`group-${group}`} className="mt-[clamp(48px,6vw,80px)]">
          <h2 id={`group-${group}`} className="text-[15px] font-semibold text-soft">{t.docs.groups[group]}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {docs.filter((doc) => doc.group === group).map((doc) => (
              <li key={doc.slug}>
                <a href={`${t.paths.docs}${doc.slug}/`} className="tile group block h-full rounded-[20px] bg-step p-6 no-underline">
                  <span className="display flex items-center justify-between gap-4 text-[24px] leading-[1.15] font-bold tracking-[-0.02em]">
                    {doc.title}
                    <ArrowIcon className="size-6 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                  <span className="mt-2 block text-[16px] text-soft">{doc.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Frame>
  )
}

export function DocPage({ docs, doc, alternate }: { docs: Doc[]; doc: Doc; alternate: string }) {
  const t = useCopy()
  const index = docs.indexOf(doc)
  const [previous, next] = [docs[index - 1], docs[index + 1]]
  const aside = doc.headings.length > 1 && (
    <nav aria-label={t.docs.onThisPage} className="sticky top-[100px]">
      <p className="mb-3 text-[15px] font-semibold">{t.docs.onThisPage}</p>
      <ul className="grid gap-1.5 text-[15px]">
        {doc.headings.map((heading) => (
          <li key={heading.id}><a href={`#${heading.id}`} className="link-quiet">{heading.text}</a></li>
        ))}
      </ul>
    </nav>
  )
  const way = (one: Doc | undefined, label: string, end?: boolean) =>
    one && (
      <a href={`${t.paths.docs}${one.slug}/`} className={`tile block rounded-[20px] bg-step px-6 py-5 no-underline ${end ? 'text-right sm:col-start-2' : ''}`}>
        <span className="block text-[15px] text-soft">{label}</span>
        <span className="display mt-1 block text-[22px] leading-tight font-bold tracking-[-0.02em]">{one.title}</span>
      </a>
    )
  return (
    <Frame docs={docs} current={doc.slug} alternate={alternate} aside={aside}>
      <article>
        <h1 className={title}>{doc.title}</h1>
        <p className="mt-5 max-w-[46ch] text-[clamp(20px,1.7vw,24px)] leading-[1.4]">{doc.description}</p>
        <div className="prose mt-[clamp(32px,4vw,56px)]" dangerouslySetInnerHTML={{ __html: doc.html }} />
      </article>
      <p className="mt-16">
        <a href={`${REPO}/edit/dev/${doc.file}`} className="link text-soft hover:text-cream">{t.docs.edit}</a>
      </p>
      <nav aria-label={`${t.docs.previous}, ${t.docs.next}`} className="mt-6 grid gap-3 sm:grid-cols-2">
        {way(previous, t.docs.previous)}
        {way(next, t.docs.next, true)}
      </nav>
    </Frame>
  )
}
