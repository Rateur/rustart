import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { DOWNLOAD, REPO, t } from './copy'
import { art, games, type Game } from './games'
import { GlassButton, GlassCard, GlassOn, glassReady, Switch } from './glass'
import { Centered, Launcher, tint } from './Launcher'

const CONTRIBUTING = `${REPO}/blob/main/.github/CONTRIBUTING.md`
const DISCUSSIONS = `${REPO}/discussions`
const SUMI = 'https://sumi-island.com'

/** One step of an entrance: the parts of a section rise in this order. */
const rise = (i: number) => ({ 'data-rise': '', style: { '--i': i } as CSSProperties })

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
)

/** The mark of docs/brand.md, drawn as index.html draws it, so the opening's logo lands on its exact twin. */
const Mark = (props: { className?: string; 'data-mark'?: string }) => (
  <svg viewBox="0 0 804 804" aria-hidden {...props}>
    <g transform="translate(-110 -102)">
      <path fill="#8A2F17" d="M300 184H560A108 108 0 0 1 655 240.6A134 134 0 0 0 642 240H382A134 134 0 0 0 248 374V634A134 134 0 0 0 248.6 647A108 108 0 0 1 192 552V292A108 108 0 0 1 300 184Z" />
      <path fill="#E4602E" d="M382 266H642A108 108 0 0 1 737 322.6A134 134 0 0 0 724 322H464A134 134 0 0 0 330 456V716A134 134 0 0 0 330.6 729A108 108 0 0 1 274 634V374A108 108 0 0 1 382 266Z" />
      <path fill="#F4F1EA" d="M464 348H724A108 108 0 0 1 832 456V716A108 108 0 0 1 724 824H464A108 108 0 0 1 356 716V456A108 108 0 0 1 464 348Z" />
      <path fill="#0B0B0F" d="M539.8 504V668Q539.8 692 560.6 680L702.6 598Q723.4 586 702.6 574L560.6 492Q539.8 480 539.8 504Z" />
    </g>
  </svg>
)

export function App() {
  // The game picked in the preview: the first screen takes its colour, as the launcher does.
  const [game, setGame] = useState(games[0])
  const [glass, setGlass] = useState(false)
  useEffect(() => void glassReady.then(() => setGlass(true)), [])
  return (
    <GlassOn value={glass}>
      <div id="top" className="transition-[background-color] duration-700 ease-out" style={{ background: game.deep }}>
        <Header />
        <Hero game={game} onGame={setGame} />
      </div>
      <main>
        <Stores />
        <Playing />
        <Rest />
        <Privacy />
        <Open />
      </main>
      <Footer />
    </GlassOn>
  )
}

function Header() {
  return (
    <header className="flex h-[76px] items-center gap-x-7 px-(--margin)">
      {/* The brand's horizontal lockup: the name's caps stand at a third of the mark's box, right against it. */}
      <a href="#top" aria-label={t.home} className="mr-auto flex items-center rounded-lg">
        <Mark data-mark="" className="size-11" />
        <img data-name src="/wordmark-dark.svg" alt="" width={1201.5} height={344} className="h-6 w-auto" />
      </a>
      <nav aria-label={t.menu} className="hidden items-center gap-7 text-[15px] lg:flex">
        <a href="#stores" className="no-underline hover:underline">{t.nav.stores}</a>
        <a href="#playing" className="no-underline hover:underline">{t.nav.playing}</a>
        <a href="#privacy" className="no-underline hover:underline">{t.nav.privacy}</a>
        <a href="#contribute" className="no-underline hover:underline">{t.nav.contribute}</a>
      </nav>
      <a href={t.other.href} hrefLang={t.other.lang} lang={t.other.lang} className="text-[15px] no-underline hover:underline">{t.other.label}</a>
      <GlassButton asChild material="tinted" className="bg-cream text-ink">
        <a href={DOWNLOAD}>{t.download}</a>
      </GlassButton>
    </header>
  )
}

function Hero({ game, onGame }: { game: Game; onGame: (game: Game) => void }) {
  return (
    <section aria-labelledby="title" className="px-(--margin) pb-(--margin)">
      <div className="grid gap-x-10 gap-y-7 pt-[clamp(28px,6vh,72px)] pb-[clamp(32px,6vh,64px)] lg:grid-cols-12 lg:items-end">
        <h1 id="title" className="text-[clamp(44px,6.6vw,108px)] leading-[0.95] font-bold tracking-[-0.04em] lg:col-span-7">{t.title}</h1>
        <div className="lg:col-span-5">
          <p className="max-w-[44ch]">{t.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <GlassButton asChild size="lg" material="tinted" className="bg-white text-black" icon={<DownloadIcon />} iconPosition="start">
              <a href={DOWNLOAD}>{t.get}</a>
            </GlassButton>
            <GlassButton asChild size="lg">
              <a href={REPO}>{t.source}</a>
            </GlassButton>
          </div>
          <p className="mt-4 text-[15px] text-soft">{t.note}</p>
        </div>
      </div>
      <figure className="m-0">
        <Launcher game={game} onGame={onGame} />
        <figcaption className="mt-3 text-[15px] text-soft">{t.demo}</figcaption>
      </figure>
    </section>
  )
}

const gap = 'pt-[clamp(96px,13vw,200px)]'
const h2 = 'text-[clamp(30px,3vw,44px)] leading-[1.05] font-bold tracking-[-0.03em]'

function Stores() {
  const s = t.stores
  return (
    <section id="stores" aria-labelledby="stores-title" className={`${gap} px-(--margin)`}>
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <h2 id="stores-title" {...rise(0)} className={`${h2} lg:col-span-5`}>{s.title}</h2>
        <p {...rise(1)} className="max-w-[46ch] lg:col-span-6 lg:col-start-7">{s.lead}</p>
      </div>
      <ul className="mt-[clamp(48px,6vw,96px)]">
        {s.list.map((store, i) => (
          <li key={store.name} {...rise(i)} className="flex flex-col gap-x-8 pb-2 lg:flex-row lg:items-baseline lg:justify-between lg:pb-0">
            <span className="display text-[clamp(52px,10vw,156px)] leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap [font-stretch:112%]">{store.name}</span>
            <span className="mb-4 text-soft lg:m-0 lg:max-w-[26ch] lg:text-right">{store.reads}</span>
          </li>
        ))}
      </ul>
      <div className="mt-[clamp(48px,6vw,96px)] grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <p {...rise(0)} className="max-w-[44ch] lg:col-span-5 lg:col-start-1">{s.art}</p>
        <p {...rise(1)} className="max-w-[44ch] lg:col-span-5 lg:col-start-7">{s.launch}</p>
      </div>
    </section>
  )
}

/** A piece of the launcher, as a picture: the game's art and the app's own glass, not clickable. */
function Shot({ game, label, children }: { game: Game; label: string; children: ReactNode }) {
  return (
    <figure className="m-0">
      <div inert data-ui className="relative isolate flex min-h-[280px] flex-col overflow-hidden rounded-[24px] text-white lg:aspect-[16/9]" style={{ background: game.deep, ...tint(game) }}>
        <img src={art(game, 'hero')} alt="" loading="lazy" width={1920} height={1080} className="absolute inset-0 -z-10 size-full object-cover" />
        <div className="absolute inset-0 -z-10" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 40%, ${game.deep}33 90%)` }} />
        {children}
      </div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  )
}

const programs = [
  { name: 'Microsoft Edge', memory: 1.2, unit: 'gb', close: false },
  { name: 'Wallpaper Engine', memory: 412, unit: 'mb', close: true },
  { name: 'Discord', memory: 386, unit: 'mb', close: true },
] as const

function Playing() {
  const p = t.playing
  // The switches draw with a glass of their own, compiled when they first mount: only once the section comes near.
  const section = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setNear(true)
      watch.disconnect()
    }, { rootMargin: '50% 0px' })
    watch.observe(section.current!)
    return () => watch.disconnect()
  }, [])
  // The first games of the preview's library, each in one step: launched, behind the programs to close, being played.
  const [launched, closing, , , , played] = games
  const memory = (one: (typeof programs)[number]) => `${one.memory.toLocaleString(document.documentElement.lang)} ${t.ui[one.unit]}`
  const shots = [
    <Shot key="programs" game={closing} label={p.programsShown}>
      <div className="m-auto w-full max-w-[25rem] p-5">
        <GlassCard className="rounded-[30px] p-5">
          <p className="text-lg font-semibold">{p.programs}</p>
          <p className="mt-1 text-[15px] leading-snug opacity-85">{p.programsHint}</p>
          <ul className="mt-3">
            {programs.map((one) => (
              <li key={one.name} className="flex h-11 items-center gap-3 text-[15px]">
                <span className="min-w-0 flex-1 truncate font-medium">{one.name}</span>
                <span className="text-[13px] opacity-75 tabular-nums">{memory(one)}</span>
                {near ? <Switch checked={one.close} /> : <span className="inline-block h-7 w-16" />}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </Shot>,
    <Shot key="launch" game={launched} label={p.launchShown}>
      <div className="mt-auto p-6 sm:p-8">
        <p className="display text-[clamp(30px,3vw,40px)] leading-none font-bold tracking-[-0.035em]">{launched.name}</p>
        <p className="mt-2 text-white/85">{t.ui.opening(launched.store)}</p>
        <GlassButton size="lg" material="tinted" className="mt-5 bg-white text-[17px] text-black" icon={<Spinner />}>{t.ui.preparing}</GlassButton>
      </div>
    </Shot>,
    <Shot key="playing" game={played} label={p.playingShown}>
      <div className="relative min-h-[300px] flex-1">
        <Centered>
          <p className="display text-[clamp(30px,3vw,40px)] leading-none font-bold tracking-[-0.035em]">{played.name}</p>
          <p className="max-w-[40ch] text-[15px] text-white/85">{t.ui.running(t.ui.clock(42 * 60 + 7))}</p>
          <GlassButton size="lg" className="text-[17px]">{t.ui.quit}</GlassButton>
        </Centered>
      </div>
    </Shot>,
    <Shot key="ended" game={launched} label={p.endedShown}>
      <div className="mt-auto p-5 sm:p-8">
        <GlassCard className="max-w-[23rem] rounded-[24px] px-5 py-4">
          <p className="font-semibold">{p.over}</p>
          <p className="text-[15px] opacity-85">{t.ui.summary(launched.name, 42, ['Wallpaper Engine', 'Discord'])}</p>
        </GlassCard>
      </div>
    </Shot>,
  ]
  return (
    <section ref={section} id="playing" aria-labelledby="playing-title" className={`${gap} px-(--margin)`}>
      <h2 id="playing-title" {...rise(0)} className={h2}>{p.title}</h2>
      <ol className="mt-[clamp(40px,5vw,72px)] grid gap-[clamp(56px,7vw,112px)]">
        {p.steps.map((step, i) => (
          <li key={i} className="grid items-center gap-x-10 gap-y-5 lg:grid-cols-12">
            <p {...rise(0)} className="max-w-[40ch] text-soft lg:col-span-4">
              <strong className="font-semibold text-cream">{step.lead}</strong>
              {step.rest}
            </p>
            <div {...rise(1)} className="lg:col-span-7 lg:col-start-6">{shots[i]}</div>
          </li>
        ))}
      </ol>
    </section>
  )
}

const Spinner = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" data-glass-spin="" aria-hidden>
    <path d="M21 12a9 9 0 1 1-6.22-8.56" />
  </svg>
)

function Rest() {
  const r = t.rest
  const [active, setActive] = useState(r.groups[0].items[0])
  return (
    <section aria-labelledby="rest-title" className="mt-[clamp(96px,13vw,200px)] bg-step px-(--margin) py-[clamp(64px,8vw,120px)]">
      <h2 id="rest-title" {...rise(0)} className={h2}>{r.title}</h2>
      <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-10">
        {r.groups.map((group, i) => (
          <div key={group.name} {...rise(i + 1)} className="lg:col-span-3">
            <h3 className="mb-3 text-[15px] font-semibold text-soft">{group.name}</h3>
            <ul className="display text-[24px] leading-[1.15] font-semibold tracking-[-0.02em] text-soft">
              {group.items.map((item) => (
                <li key={item[0]}>
                  {/* Pointing or focusing a line reads its detail in the column at the right. */}
                  <button
                    type="button"
                    onPointerEnter={() => setActive(item)}
                    onFocus={() => setActive(item)}
                    onClick={() => setActive(item)}
                    className={`cursor-default py-1.5 text-start text-balance transition-colors duration-200 hover:text-cream ${item === active ? 'text-cream' : ''}`}
                  >
                    {item[0]}
                    <span className="sr-only">. {item[1]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-soft lg:hidden">{group.sum}</p>
          </div>
        ))}
        <div aria-hidden className="hidden lg:col-span-3 lg:block">
          <p className="font-semibold">{active[0]}</p>
          <p className="mt-1">{active[1]}</p>
        </div>
      </div>
    </section>
  )
}

function Privacy() {
  const p = t.privacy
  return (
    <section id="privacy" aria-labelledby="privacy-title" className={`${gap} px-(--margin)`}>
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <h2 id="privacy-title" {...rise(0)} className={`${h2} lg:col-span-4`}>{p.title}</h2>
        <p {...rise(1)} className="text-[clamp(20px,1.7vw,24px)] leading-[1.4] lg:col-span-8">{p.text}</p>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8 lg:col-start-5">
          {p.facts.map(([label, value], i) => (
            <div key={label} {...rise(i)}>
              <dt className="text-[15px] text-soft">{label}</dt>
              <dd className="display m-0 mt-1 text-[24px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Open() {
  const o = t.open
  return (
    <section id="contribute" aria-labelledby="open-title" className="mt-[clamp(96px,13vw,200px)] bg-step px-(--margin) py-[clamp(56px,8vw,120px)]">
      <div className="grid items-center gap-x-10 gap-y-10 md:grid-cols-2">
        <img {...rise(0)} src="/icon.svg" alt={o.icon} width={1024} height={1024} loading="lazy" className="mx-auto aspect-square w-full max-w-[520px]" />
        <div className="flex flex-col gap-6">
          <h2 id="open-title" {...rise(1)} className={h2}>{o.title}</h2>
          <p {...rise(2)} className="max-w-[46ch]">{o.text}</p>
          <div {...rise(3)} className="flex flex-wrap gap-3">
            <GlassButton asChild size="lg" material="tinted" className="bg-cream text-ink">
              <a href={CONTRIBUTING}>{o.contributing}</a>
            </GlassButton>
            <GlassButton asChild size="lg">
              <a href={DISCUSSIONS}>{o.discussions}</a>
            </GlassButton>
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const f = t.footer
  return (
    <footer className="overflow-hidden bg-cream px-(--margin) pt-[clamp(64px,9vw,140px)] text-ink">
      <h2 className={h2}>{f.invite}</h2>
      <img src="/wordmark-light.svg" alt="Rustart" width={1201.5} height={344} loading="lazy" className="settle mt-4 -mb-[2%] block h-auto w-full" />
      <div className="grid gap-x-10 gap-y-12 pt-[clamp(32px,5vw,72px)] md:grid-cols-12">
        <ul className="display grid gap-2 text-[24px] leading-tight font-bold tracking-[-0.02em] md:col-span-5">
          <li><a href={DOWNLOAD}>{t.get}</a></li>
          <li><a href={REPO}>GitHub</a></li>
          <li><a href={DISCUSSIONS}>Discussions</a></li>
        </ul>
        <div className="grid grid-cols-2 gap-x-10 gap-y-8 text-[15px] sm:grid-cols-3 md:col-span-7">
          <FooterList title={f.project} links={[[f.releases, `${REPO}/releases`], [f.licence, `${REPO}/blob/main/LICENSE`], [t.open.contributing, CONTRIBUTING], [f.report, `${REPO}/issues/new/choose`]]} />
          <FooterList title={f.language} links={[['English', '/', 'en'], ['Français', '/fr/', 'fr']]} />
          <FooterList title={f.elsewhere} links={[[f.sumi, SUMI]]} />
        </div>
      </div>
      <div className="mt-[clamp(64px,8vw,120px)] flex flex-wrap justify-between gap-4 pb-8 text-[15px] text-[#55514a]">
        <p className="m-0">{f.legal}</p>
        <a href="#top">{f.top}</a>
      </div>
    </footer>
  )
}

function FooterList({ title, links }: { title: string; links: [label: string, href: string, lang?: string][] }) {
  return (
    <div>
      <h3 className="mb-3 text-[15px] font-semibold">{title}</h3>
      <ul className="grid gap-1.5 text-[#55514a]">
        {links.map(([label, href, lang]) => (
          <li key={href}><a href={href} lang={lang} hrefLang={lang} className="no-underline hover:underline hover:text-ink">{label}</a></li>
        ))}
      </ul>
    </div>
  )
}

