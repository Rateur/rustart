// What every page shares: the mark, the header and the footer.

import { Cancel01Icon, Menu01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type ReactNode } from 'react'

import { CONTRIBUTING, DISCUSSIONS, DOWNLOAD, ISSUES, LICENSE, RELEASES, REPO, SUMI, useCopy } from './copy'
import { GlassButton, useRealGlass } from './glass'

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

type ButtonProps = { href: string; children: ReactNode; icon?: ReactNode; size?: 'md' | 'lg'; lang?: string; quiet?: boolean; dark?: boolean }

/**
 * The page's links drawn as buttons. The main action keeps one look everywhere, flat cream with ink (`dark`: flat
 * ink, on the cream band): tinted glass would turn grey and take on the light behind it. The second choice
 * (`quiet`) is the app's clear glass.
 */
export function Button({ href, children, icon, size = 'lg', lang, quiet, dark }: ButtonProps) {
  const link = <a href={href} lang={lang} hrefLang={lang}>{children}</a>
  if (quiet)
    return (
      <GlassButton asChild size={size} icon={icon} iconPosition="start">
        {link}
      </GlassButton>
    )
  return (
    <a href={href} lang={lang} hrefLang={lang} className={`button ${dark ? 'button-dark' : ''} ${size === 'md' ? 'h-10 px-5 text-sm' : 'h-12 px-6 text-small'}`}>
      {icon}
      {children}
    </a>
  )
}

/** Where the page stands: the section in view or the docs, marked in the menu, and the same page in the other language. */
export type Where = { current?: 'stores' | 'playing' | 'docs' | 'open'; alternate: string }

type NavLink = { key: string; label: string; href: string; current?: 'page' | 'true' }

/** The phone menu's rows: the sections, then the other language and the star. A row pressed closes the menu. */
function MenuLinks({ links, alternate, onPick }: { links: NavLink[]; alternate: string; onPick?: () => void }) {
  const t = useCopy()
  return (
    <>
      <nav aria-label={t.menu}>
        {links.map((link) => (
          <a key={link.key} href={link.href} aria-current={link.current} onClick={onPick} data-glass-pick="" className="menu-link">{link.label}</a>
        ))}
      </nav>
      <div className="menu-more">
        <a href={alternate} hrefLang={t.other.lang} lang={t.other.lang} onClick={onPick} data-glass-pick="" className="menu-link">{t.other.name}</a>
        <a href={REPO} onClick={onPick} data-glass-pick="" className="menu-link"><StarIcon />{t.starOnGitHub}</a>
      </div>
    </>
  )
}

/** The bars and the cross, one fading into the other as the sheet opens and closes (styles.css, `[aria-expanded]`). */
const MenuIcon = () => (
  <span aria-hidden className="menu-icon">
    <HugeiconsIcon icon={Menu01Icon} />
    <HugeiconsIcon icon={Cancel01Icon} />
  </span>
)

/** Round, the size of the header's glass buttons; its hit area runs 2 px past its glass, to 44 px. */
const ROUND = 'relative h-10! w-10 px-0! after:absolute after:-inset-0.5 lg:hidden'

/**
 * The phone's menu, below the desk's width. Drawn first in CSS, a button of the glass's own fallback and a frosted
 * sheet, run by index.html's script so it works on every page. Once the glass is on (glass.tsx), the library's popover
 * takes their place, as the app's own popovers are made (src/components/QuitButton.tsx): the button's glass unfolds
 * into the sheet over it, and its cross lands where the button was.
 */
function PhoneMenu({ links, alternate }: { links: NavLink[]; alternate: string }) {
  const t = useCopy()
  const glass = useRealGlass()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!glass) return
    // The sheet in CSS may be open as the glass comes: the popover carries on from it, and the page is no longer held
    // by index.html's script but by the popover.
    const html = document.documentElement
    if (html.classList.contains('menu-open')) {
      html.classList.remove('menu-open')
      for (const part of document.getElementById('root')!.children) (part as HTMLElement).inert = false
      setOpen(true)
    }
    // Wide enough for the header's own links: the sheet has no place any more. Tailwind's `lg` (64rem): keep them equal.
    const wide = matchMedia('(min-width: 1024px)')
    const close = () => wide.matches && setOpen(false)
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [glass])
  if (!glass)
    return (
      <GlassButton asChild className={ROUND}>
        <button type="button" data-menu-button aria-expanded="false" aria-controls="menu" aria-label={t.menuButton}>
          <MenuIcon />
        </button>
      </GlassButton>
    )
  const { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTrigger } = glass
  return (
    // Modal: the page behind stays where it is, out of reach until the sheet closes.
    <GlassPopover open={open} onOpenChange={setOpen} modal>
      {/* Filled with the page's own dark, as the app's power button is: the sheet takes it on, and reads over any page. */}
      <GlassPopoverTrigger data-glass-fill="" aria-label={t.menuButton} className={`${ROUND} bg-step!`}>
        <HugeiconsIcon icon={Menu01Icon} aria-hidden className="menu-glyph" />
      </GlassPopoverTrigger>
      <GlassPopoverContent over="edge" align="end" className="menu-glass">
        <GlassPopoverClose aria-label={t.closeMenu} className="absolute! top-0 right-0 z-10 h-10! w-10 px-0! after:absolute after:-inset-0.5">
          <HugeiconsIcon icon={Cancel01Icon} aria-hidden className="menu-glyph" />
        </GlassPopoverClose>
        <div className="menu-rows">
          <MenuLinks links={links} alternate={alternate} onPick={() => setOpen(false)} />
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  )
}

/** The CSS sheet under the header, opened by the button above. Over the page: index.html opens and closes it, locks
 * the page behind and keeps the focus. Once the glass is on, the popover is the sheet. */
function MenuSheet({ links, alternate }: { links: NavLink[]; alternate: string }) {
  if (useRealGlass()) return null
  return (
    <div id="menu" data-menu hidden className="menu-scrim lg:hidden">
      <div className="menu-sheet">
        <MenuLinks links={links} alternate={alternate} />
      </div>
    </div>
  )
}

/** The download arrow over its tray. Pressed, the arrow drops into the tray and a check draws itself in (styles.css). */
const DownloadGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="download-glyph">
    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    <path className="glyph-arrow" d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5" />
    <path className="glyph-check" pathLength={1} d="M8 12.5l3 3 5-6" />
  </svg>
)

/**
 * The page's download, at its top and at its end, one and the same: a real link to the installer, so it downloads
 * with no script at all and opens a tab on a middle click. Pressed, index.html sets the rest going on top of it, in
 * styles.css: the arrow drops into its tray as a check, the label turns to say the download started (both labels
 * share one place, so the button keeps its width), and the next steps unfold under it. `children` stand beside it,
 * or below the steps on a phone, where they would come between.
 */
export function DownloadButton({ dark, heading: Heading, children }: { dark?: boolean; heading: 'h2' | 'h3'; children?: ReactNode }) {
  const t = useCopy()
  const s = t.started
  return (
    <div data-cta className="flex flex-wrap gap-3">
      <a href={DOWNLOAD} data-download className={`button h-12 px-6 text-small ${dark ? 'button-dark' : ''}`}>
        <DownloadGlyph />
        <span className="download-label">
          <span>{t.get}</span>
          <span aria-hidden>{s.label}</span>
        </span>
      </a>
      {children && <div className="max-sm:order-2">{children}</div>}
      {/* Its heading takes the focus as it opens, and says the download started to a screen reader. */}
      <div data-steps hidden className="download-steps basis-full max-sm:order-1">
        <Heading tabIndex={-1} className="text-[17px] font-semibold tracking-normal outline-none font-stretch-normal">
          <span className="sr-only">{s.label}. </span>
          {s.title}
        </Heading>
        <ol className="mt-2 grid list-decimal gap-1.5 pl-5 text-[16px] leading-snug">
          {s.steps.map((step) => (
            <li key={step.join('')}>{step.map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}</li>
          ))}
        </ol>
        <a href={`${t.paths.docs}getting-started/`} className="link mt-3 inline-block text-[16px] font-semibold">{s.guide}</a>
      </div>
    </div>
  )
}

/**
 * Stays at the top of the screen: clear over the first screen, then a bar of frosted ink once the page has moved
 * (`lifted`; always on the pages that have no first screen). Below the desk's width, its links fold into the phone's
 * menu.
 */
export function Header({ where, lifted = true }: { where: Where; lifted?: boolean }) {
  const t = useCopy()
  const home = t.paths.home
  const links: NavLink[] = (
    [
      ['stores', t.nav.stores, `${home}#stores`],
      ['playing', t.nav.playing, `${home}#playing`],
      ['docs', t.nav.docs, t.paths.docs],
      ['open', t.nav.open, `${home}#open`],
    ] as const
  ).map(([key, label, href]) => ({ key, label, href, current: where.current === key ? (key === 'docs' ? 'page' : 'true') : undefined }))
  return (
    <>
      <a href="#main" className="skip">{t.skip}</a>
      <header data-lifted={lifted || undefined} className="header sticky top-0 z-30 flex h-(--header) items-center gap-x-3 px-(--margin) text-small sm:gap-x-6">
        {/* The brand's horizontal lockup: the name's caps stand at a third of the mark's box, right against it. */}
        <a href={home} aria-label={t.home} className="mr-auto flex shrink-0 items-center rounded-lg">
          <Mark data-mark="" className="size-11" />
          {/* Under 360 px, the mark alone: the name would push the menu off the screen. */}
          <img data-name src="/wordmark-dark.svg" alt="" width={1201.5} height={344} className="h-6 w-auto max-[22.5rem]:hidden" />
        </a>
        <nav aria-label={t.menu} className="hidden items-center gap-6 lg:flex">
          {links.map((link) => (
            <a key={link.key} href={link.href} aria-current={link.current} className="link-quiet">{link.label}</a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <Button href={where.alternate} lang={t.other.lang} size="md" quiet>
            <span aria-hidden>{t.other.label}</span>
            <span className="sr-only">{t.other.name}</span>
          </Button>
          <Button href={REPO} size="md" icon={<StarIcon />} quiet>
            <span aria-hidden>{t.star}</span>
            <span className="sr-only">{t.starLabel}</span>
          </Button>
        </div>
        <Button href={DOWNLOAD} size="md">{t.download}</Button>
        <PhoneMenu links={links} alternate={where.alternate} />
      </header>
      {/* Outside the header: its frosting would hold a fixed sheet inside its own box. */}
      <MenuSheet links={links} alternate={where.alternate} />
    </>
  )
}

function FooterList({ title, links }: { title: string; links: [label: string, href: string, lang?: string][] }) {
  return (
    <div>
      <h2 className="mb-3 text-small font-semibold tracking-normal text-cream font-stretch-normal">{title}</h2>
      <ul className="grid">
        {links.map(([label, href, lang]) => (
          <li key={href}>
            <a href={href} lang={lang} hrefLang={lang} className="link-quiet inline-block py-1.5">{label}</a>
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
    <footer className="deferred overflow-hidden px-(--margin) pt-[clamp(56px,8vw,120px)] text-small text-soft">
      {children}
      {/* The file keeps the brand's clear space, 40 of its 1201.5 units on each side: widened by that much, the letters
          themselves meet the page's margins. */}
      {big && <img src="/wordmark-dark.svg" alt="Rustart" width={1201.5} height={344} loading="lazy" className="settle mb-[clamp(48px,6vw,96px)] -mx-[3.567%] block h-auto w-[107.13%] max-w-none" />}
      <div className="grid grid-cols-2 gap-x-10 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
        <FooterList title={f.project} links={[[f.releases, RELEASES], [t.nav.docs, t.paths.docs], [f.licence, LICENSE], [t.open.contributing, CONTRIBUTING]]} />
        <FooterList title={f.community} links={[[t.starOnGitHub, REPO], [t.open.issues, ISSUES], [t.open.discussions, DISCUSSIONS]]} />
        <FooterList title={f.language} links={[['English', '/', 'en'], ['Français', '/fr/', 'fr']]} />
        <FooterList title={f.elsewhere} links={[[f.sumi, SUMI]]} />
        <FooterList title="Rustart" links={[[f.legal, `${t.paths.docs}legal/`], [f.top, '#']]} />
      </div>
      <div className="mt-[clamp(48px,6vw,96px)] grid gap-3 pb-10 lg:grid-cols-2 lg:gap-10">
        <p className="m-0 max-w-[64ch]">{f.trademarks}</p>
        <p className="m-0 lg:text-right">{f.privacy}</p>
      </div>
    </footer>
  )
}
