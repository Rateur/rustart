// What every page shares: the mark, the header and the footer.

import { useRef, type ReactNode } from 'react'

import { CONTRIBUTING, DISCUSSIONS, DOWNLOAD, ISSUES, LICENSE, RELEASES, REPO, SUMI, useCopy } from './copy'

/** The mark of docs/brand.md, drawn as index.html draws it, so the opening's logo lands on its exact twin. */
export const Mark = (props: { className?: string; 'data-mark'?: string }) => (
  <svg viewBox="0 0 804 804" aria-hidden {...props}>
    <g transform="translate(-110 -102)">
      <path fill="#8A2F17" d="M300 184H560A108 108 0 0 1 655 240.6A134 134 0 0 0 642 240H382A134 134 0 0 0 248 374V634A134 134 0 0 0 248.6 647A108 108 0 0 1 192 552V292A108 108 0 0 1 300 184Z" />
      <path fill="#E4602E" d="M382 266H642A108 108 0 0 1 737 322.6A134 134 0 0 0 724 322H464A134 134 0 0 0 330 456V716A134 134 0 0 0 330.6 729A108 108 0 0 1 274 634V374A108 108 0 0 1 382 266Z" />
      <path fill="#F4F1EA" d="M464 348H724A108 108 0 0 1 832 456V716A108 108 0 0 1 724 824H464A108 108 0 0 1 356 716V456A108 108 0 0 1 464 348Z" />
      <path fill="#0B0B0F" d="M539.8 504V668Q539.8 692 560.6 680L702.6 598Q723.4 586 702.6 574L560.6 492Q539.8 480 539.8 504Z" />
    </g>
  </svg>
)

export const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
)

export const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z" />
  </svg>
)

export const ArrowIcon = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
)

/** The page's own buttons, flat: the glass belongs to the launcher shown in the page. `quiet` is the second choice. */
export function Button({ href, children, icon, quiet, small }: { href: string; children: ReactNode; icon?: ReactNode; quiet?: boolean; small?: boolean }) {
  return (
    <a href={href} className={`button ${quiet ? 'button-quiet' : ''} ${small ? 'h-10 px-5 text-[15px]' : 'h-12 px-6 text-[16px]'}`}>
      {icon}
      {children}
    </a>
  )
}

/** Where the page stands: the section in view or the docs, marked in the menu, and the same page in the other language. */
export type Where = { current?: 'stores' | 'playing' | 'docs' | 'open'; alternate: string }

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <path d="M4 8h16M4 16h16" />
  </svg>
)

/**
 * Stays at the top of the screen: clear over the first screen, then a bar of frosted ink once the page has moved
 * (`lifted`; always on the pages that have no first screen). Below the desk's width, its links fold into a menu that
 * works without code.
 */
export function Header({ where, lifted = true }: { where: Where; lifted?: boolean }) {
  const t = useCopy()
  const home = t.paths.home
  const menu = useRef<HTMLDetailsElement>(null)
  const links = [
    ['stores', t.nav.stores, `${home}#stores`],
    ['playing', t.nav.playing, `${home}#playing`],
    ['docs', t.nav.docs, t.paths.docs],
    ['open', t.nav.open, `${home}#open`],
  ] as const
  const current = (key: string) => (where.current === key ? (key === 'docs' ? 'page' : 'true') : undefined)
  const language = (
    <a href={where.alternate} hrefLang={t.other.lang} lang={t.other.lang} aria-label={t.other.name} className="link-quiet">
      {t.other.label}
    </a>
  )
  const star = (
    <a href={REPO} aria-label={t.starLabel} className="link-quiet flex items-center gap-1.5 [&_svg]:size-[18px]">
      <StarIcon />
      {t.star}
    </a>
  )
  return (
    <header data-lifted={lifted || undefined} className="header sticky top-0 z-30 flex h-[76px] items-center gap-x-6 px-(--margin) text-[15px]">
      {/* The brand's horizontal lockup: the name's caps stand at a third of the mark's box, right against it. */}
      <a href={home} aria-label={t.home} className="mr-auto flex shrink-0 items-center rounded-lg">
        <Mark data-mark="" className="size-11" />
        <img data-name src="/wordmark-dark.svg" alt="" width={1201.5} height={344} className="h-6 w-auto" />
      </a>
      <nav aria-label={t.menu} className="hidden items-center gap-6 lg:flex">
        {links.map(([key, label, href]) => (
          <a key={key} href={href} aria-current={current(key)} className="link-quiet">{label}</a>
        ))}
      </nav>
      <div className="hidden items-center gap-6 lg:flex">
        {language}
        {star}
      </div>
      <Button href={DOWNLOAD} small>{t.download}</Button>
      <details ref={menu} className="menu lg:hidden">
        <summary aria-label={t.menuButton} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/10 hover:bg-white/17 [&_svg]:size-5">
          <MenuIcon />
        </summary>
        {/* A link inside the page closes the menu behind it. */}
        <div className="menu-panel" onClick={(event) => (event.target as Element).closest('a') && menu.current?.removeAttribute('open')}>
          <nav aria-label={t.menu} className="grid">
            {links.map(([key, label, href]) => (
              <a key={key} href={href} aria-current={current(key)} className="menu-link">{label}</a>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between gap-6 px-3 pt-3">
            {language}
            {star}
          </div>
        </div>
      </details>
    </header>
  )
}

function FooterList({ title, links }: { title: string; links: [label: string, href: string, lang?: string][] }) {
  return (
    <div>
      <h2 className="mb-3 text-[15px] font-semibold text-cream">{title}</h2>
      <ul className="grid gap-1.5">
        {links.map(([label, href, lang]) => (
          <li key={href}>
            <a href={href} lang={lang} hrefLang={lang} className="link-quiet">{label}</a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** `big` sets the name across the whole width, as the close of the home page. */
export function Footer({ big, children }: { big?: boolean; children?: ReactNode }) {
  const t = useCopy()
  const f = t.footer
  return (
    <footer className="overflow-hidden px-(--margin) pt-[clamp(56px,8vw,120px)] text-[15px] text-soft">
      {children}
      {big && <img src="/wordmark-dark.svg" alt="Rustart" width={1201.5} height={344} loading="lazy" className="settle mb-[clamp(48px,6vw,96px)] block h-auto w-full" />}
      <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
        <FooterList title={f.project} links={[[f.releases, RELEASES], [t.nav.docs, t.paths.docs], [f.licence, LICENSE], [t.open.contributing, CONTRIBUTING]]} />
        <FooterList title={f.community} links={[[t.starOnGitHub, REPO], [t.open.issues, ISSUES], [t.open.discussions, DISCUSSIONS]]} />
        <FooterList title={f.language} links={[['English', '/', 'en'], ['Français', '/fr/', 'fr']]} />
        <FooterList title={f.elsewhere} links={[[f.sumi, SUMI]]} />
        <FooterList title="Rustart" links={[[f.legal, t.paths.legal], [f.top, '#']]} />
      </div>
      <div className="mt-[clamp(48px,6vw,96px)] grid gap-3 pb-10 lg:grid-cols-2 lg:gap-10">
        <p className="m-0 max-w-[64ch]">{f.trademarks}</p>
        <p className="m-0 lg:text-right">{f.privacy}</p>
      </div>
    </footer>
  )
}
