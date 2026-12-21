// The home page: what Rustart is, shown working, then each thing it promises with its proof, and the ways to get it.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { Ambient } from '@/components/Ambient'

import { CONTRIBUTING, DISCUSSIONS, DOWNLOAD, ISSUES, RELEASES, REPO, useCopy } from './copy'
import { ArrowIcon, Button, DownloadIcon, Footer, Header, StarIcon, type Where } from './frame'
import { art, cardHeight, games, heroes, type Game, type Store } from './games'
import { GlassButton, GlassCard, GlassOn, glassReady, Switch, Tabs } from './glass'
import { CLOSED, Centered, Launcher, tint } from './Launcher'
import { Logo } from './logos'

/** One step of an entrance: the parts of a section rise in this order (main.tsx). */
const rise = (i: number) => ({ 'data-rise': '', style: { '--i': i } as CSSProperties })

const gap = 'pt-[clamp(120px,14vw,220px)]'
const h2 = 'text-[clamp(32px,3.2vw,48px)] leading-[1.04] font-bold tracking-[-0.03em]'

// The five stores whose games Rustart reads, and the launchers its Launchers tab opens besides them (launchers.rs).
const STORES = [
  { key: 'steam', name: 'Steam', logo: 'Steam', store: 'Steam' },
  { key: 'epic', name: 'Epic Games', logo: 'Epic Games', store: 'Epic Games' },
  { key: 'gog', name: 'GOG Galaxy', logo: 'GOG', store: 'GOG' },
  { key: 'xbox', name: 'Xbox', logo: '', store: 'Xbox' },
  { key: 'modrinth', name: 'Modrinth', logo: 'Modrinth', store: 'Modrinth' },
] as const satisfies { key: string; name: string; logo: string; store: Store }[]
const LAUNCHERS = ['EA app', 'Ubisoft Connect', 'Battle.net', 'Rockstar Games', 'Microsoft Store', 'Minecraft Launcher', 'HoYoPlay', 'GRYPHLINK']

const of = (store: Store) => games.filter((game) => game.store === store)

/** The section in view, for the header to mark, and whether the page has moved from its top. */
function useWhere() {
  const [current, setCurrent] = useState<Where['current']>()
  const [lifted, setLifted] = useState(false)
  useEffect(() => {
    const lift = () => setLifted(scrollY > 8)
    lift()
    addEventListener('scroll', lift, { passive: true })
    // A section counts as in view once it crosses the band just under the header.
    const watch = new IntersectionObserver(
      (seen) => {
        for (const entry of seen) if (entry.isIntersecting) setCurrent(entry.target.id as Where['current'])
        if (scrollY < innerHeight / 2) setCurrent(undefined)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    for (const id of ['stores', 'playing', 'open', 'download']) watch.observe(document.getElementById(id)!)
    return () => {
      removeEventListener('scroll', lift)
      watch.disconnect()
    }
  }, [])
  return { current, lifted }
}

export function Home({ alternate }: { alternate: string }) {
  // The game picked in the preview: the first screen takes its light, as the launcher takes its colours.
  const [game, setGame] = useState(games[0])
  const [glass, setGlass] = useState(false)
  useEffect(() => void glassReady.then(() => setGlass(true)), [])
  const { current, lifted } = useWhere()
  return (
    <GlassOn value={glass}>
      <Header where={{ current, alternate }} lifted={lifted} />
      <main id="main">
        {/* Its light runs up under the header. */}
        <div className="relative isolate -mt-[76px] pt-[76px]">
          <Ambient mesh={game.mesh} className="-z-10" />
          <Hero game={game} onGame={setGame} />
        </div>
        <Stores />
        <Playing />
        <Rest />
        <Privacy />
        <Open />
        <Get />
      </main>
      <Footer big />
    </GlassOn>
  )
}

function Hero({ game, onGame }: { game: Game; onGame: (game: Game) => void }) {
  const t = useCopy()
  return (
    <section aria-labelledby="title" className="px-(--margin) pb-[clamp(40px,5vw,72px)]">
      <div className="grid gap-x-10 gap-y-7 pt-[clamp(28px,6vh,72px)] pb-[clamp(32px,6vh,64px)] lg:grid-cols-12 lg:items-end">
        <h1 id="title" className="text-[clamp(44px,6.6vw,108px)] leading-[0.95] font-bold tracking-[-0.04em] lg:col-span-7">{t.title}</h1>
        <div className="lg:col-span-5">
          <p className="max-w-[44ch]">{t.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href={DOWNLOAD} icon={<DownloadIcon />}>{t.get}</Button>
            <Button href={REPO} icon={<StarIcon />} quiet>{t.starOnGitHub}</Button>
          </div>
          {/* Over the game's light, small type stays near-white: AA over the brightest of them. */}
          <p className="mt-4 text-[15px] text-cream/90">{t.note}</p>
        </div>
      </div>
      <figure className="m-0">
        <Launcher game={game} onGame={onGame} />
        <figcaption className="mt-3 text-[15px] text-cream/90">{t.demo}</figcaption>
      </figure>
      <div className="mt-[clamp(32px,4vw,56px)] flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10">
        <p className="m-0 shrink-0 text-[15px] text-cream/90">{t.worksWith}</p>
        <ul className="flex flex-wrap items-center gap-x-[clamp(20px,3vw,48px)] gap-y-3">
          {STORES.map((store) => (
            <li key={store.key} className="display flex items-center gap-2.5 text-[clamp(18px,1.6vw,24px)] font-bold tracking-[-0.02em]">
              <Logo name={store.logo} className="size-[1.1em]" />
              {store.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** A store's games stacked like the logo's panes: each one 82/640 of the box down and right of the one behind it, the
 * gap between them cut out of the ground, and dimmer the further back. */
function Stack({ of: list, className = '' }: { of: Game[]; className?: string }) {
  const panes = list.slice(0, 3)
  const depth = [1, 0.7, 0.45]
  return (
    <div aria-hidden className={`relative aspect-[1/1.372] ${className}`}>
      {panes.map((game, i) => {
        // The front pane always stands in the front place, whatever the number of panes.
        const place = 2 - i
        return (
          <img
            key={game.id}
            src={art(game, 'card')}
            alt=""
            loading="lazy"
            width={450}
            height={cardHeight(game)}
            className="absolute aspect-[2/3] w-[74.4%] rounded-[8%/5.33%] object-cover outline-[clamp(4px,0.9vw,12px)] outline-ink transition-[filter] duration-300"
            style={{ left: `${place * 12.8}%`, top: `${place * 9.33}%`, zIndex: 3 - i, filter: `brightness(${depth[i]})`, outlineStyle: i < panes.length - 1 ? 'solid' : 'none' }}
          />
        )
      })}
    </div>
  )
}

function Stores() {
  const t = useCopy()
  const s = t.stores
  const [active, setActive] = useState<(typeof STORES)[number]>(STORES[0])
  return (
    <section id="stores" aria-labelledby="stores-title" className={`${gap} px-(--margin)`}>
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <h2 id="stores-title" {...rise(0)} className={`${h2} lg:col-span-6`}>{s.title}</h2>
        <p {...rise(1)} className="max-w-[46ch] lg:col-span-5 lg:col-start-8">{s.lead}</p>
      </div>
      <div className="mt-[clamp(40px,5vw,80px)] grid gap-x-10 lg:grid-cols-12">
        <ul className="grid gap-[clamp(28px,3vw,40px)] lg:col-span-7 lg:gap-[clamp(8px,1.4vw,20px)]">
          {STORES.map((store, i) => (
            <li key={store.key} {...rise(i)} className="grid grid-cols-[1fr_auto] items-end gap-x-5 lg:block">
              {/* Pointing or focusing a store shows its games at the right, as the launcher's own shelf would. */}
              <button
                type="button"
                onPointerEnter={() => setActive(store)}
                onFocus={() => setActive(store)}
                onClick={() => setActive(store)}
                aria-pressed={store === active}
                className={`group block min-w-0 cursor-default text-start transition-colors duration-200 lg:hover:text-cream ${store === active ? '' : 'lg:text-cream/50'}`}
              >
                <span className="display flex items-center gap-[0.22em] text-[clamp(34px,6.6vw,108px)] leading-[1.02] font-extrabold tracking-[-0.045em] [font-stretch:112%] lg:whitespace-nowrap">
                  <Logo name={store.logo} className="size-[0.66em] shrink-0" />
                  {store.name}
                </span>
                <span className={`mt-1 block text-[15px] text-soft transition-colors duration-200 lg:mt-0 ${store === active ? '' : 'lg:text-soft/75'}`}>
                  {s.reads} {s.list[store.key]}
                </span>
              </button>
              <Stack of={of(store.store)} className="w-[clamp(72px,22vw,120px)] lg:hidden" />
            </li>
          ))}
        </ul>
        <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
          <div className="sticky top-[12vh]">
            <Stack key={active.key} of={of(active.store)} className="stack-in w-full" />
            <p className="mt-5 text-[15px] text-soft">{of(active.store).map((game) => game.name).join(' · ')}</p>
          </div>
        </div>
      </div>
      <div className="mt-[clamp(72px,8vw,128px)] grid gap-x-10 gap-y-6 lg:grid-cols-12">
        <h3 {...rise(0)} className="display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] lg:col-span-5">{s.others}</h3>
        <div {...rise(1)} className="lg:col-span-7">
          <p className="max-w-[56ch]">{s.othersText}</p>
          <a href={`${t.paths.docs}stores/`} className="link mt-3 inline-block font-semibold">{s.detail}</a>
          <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 font-semibold text-soft">
            {LAUNCHERS.map((name) => (
              <li key={name} className="flex items-center gap-2">
                <Logo name={name} className="size-5" />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-[clamp(56px,6vw,96px)] grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <p {...rise(0)} className="max-w-[44ch] lg:col-span-5">{s.art}</p>
        <p {...rise(1)} className="max-w-[44ch] lg:col-span-5 lg:col-start-8">{s.launch}</p>
      </div>
    </section>
  )
}

/** A piece of the launcher, as a picture: the game's art and the app's own glass, not clickable. */
function Shot({ game, shown, children }: { game: Game; shown: boolean; children: ReactNode }) {
  return (
    <div
      inert
      aria-hidden={!shown}
      data-ui
      className={`relative isolate col-start-1 row-start-1 flex min-h-[360px] flex-col overflow-hidden rounded-[24px] text-white transition-opacity duration-300 ease-out sm:aspect-video sm:min-h-0 ${shown ? '' : 'opacity-0'}`}
      style={{ background: game.deep, ...tint(game) }}
    >
      <img src={art(game, 'hero')} {...heroes(game)} alt="" loading="lazy" width={1600} height={900} className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="absolute inset-0 -z-10" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 40%, ${game.deep}33 90%)` }} />
      {children}
    </div>
  )
}

const programs = [
  { name: 'Microsoft Edge', memory: 1.2, unit: 'gb', close: false },
  { name: 'Wallpaper Engine', memory: 412, unit: 'mb', close: true },
  { name: 'Discord', memory: 386, unit: 'mb', close: true },
] as const

const Spinner = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" data-glass-spin="" aria-hidden>
    <path d="M21 12a9 9 0 1 1-6.22-8.56" />
  </svg>
)

function Playing() {
  const t = useCopy()
  const p = t.playing
  const [step, setStep] = useState(0)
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
  // One game through the four steps, as in the app: closed for, launched, played, ended.
  const game = games.find((one) => one.id === 'baldurs-gate-3')!
  const memory = (one: (typeof programs)[number]) => `${one.memory.toLocaleString(t.lang)} ${t.ui[one.unit]}`
  const shots = [
    <div key="programs" className="m-auto w-full max-w-[25rem] p-5">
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
    </div>,
    <div key="launch" className="mt-auto p-6 sm:p-8">
      <p className="display text-[clamp(30px,3vw,44px)] leading-none font-bold tracking-[-0.035em]">{game.name}</p>
      <p className="mt-2 text-white/85">{t.ui.opening(game.store)}</p>
      <GlassButton size="lg" material="tinted" className="mt-5 bg-white text-[17px] text-black" icon={<Spinner />}>{t.ui.preparing}</GlassButton>
    </div>,
    <div key="playing" className="relative min-h-[300px] flex-1">
      <Centered>
        <p className="display text-[clamp(30px,3vw,44px)] leading-none font-bold tracking-[-0.035em]">{game.name}</p>
        <p className="max-w-[40ch] text-[15px] text-white/85">{t.ui.running(t.ui.clock(42 * 60 + 7))}</p>
        <GlassButton size="lg" className="text-[17px]">{t.ui.quit}</GlassButton>
      </Centered>
    </div>,
    <div key="ended" className="mt-auto p-5 sm:p-8">
      <GlassCard className="max-w-[23rem] rounded-[24px] px-5 py-4">
        <p className="font-semibold">{p.over}</p>
        <p className="text-[15px] opacity-85">{t.ui.summary(game.name, 42, CLOSED)}</p>
      </GlassCard>
    </div>,
  ]
  const current = p.steps[step]
  return (
    <section ref={section} id="playing" aria-labelledby="playing-title" className={`${gap} px-(--margin)`}>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
        <h2 id="playing-title" {...rise(0)} className={`${h2} lg:col-span-4 lg:row-start-1`}>{p.title}</h2>
        <div {...rise(1)} className="lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <div className="grid">
            {shots.map((shot, i) => (
              <Shot key={i} game={game} shown={i === step}>{shot}</Shot>
            ))}
          </div>
          <div data-ui className="mt-5 flex justify-center">
            <Tabs aria-label={p.stepsLabel} value={String(step)} onValueChange={(next) => setStep(Number(next))} options={p.steps.map((one, i) => ({ value: String(i), label: one.tab }))} />
          </div>
        </div>
        <div {...rise(2)} aria-live="polite" className="lg:col-span-4 lg:row-start-2 lg:self-end">
          <p key={step} className="step-in display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] text-balance">{current.lead}</p>
          <p key={`${step}-rest`} className="step-in mt-4 max-w-[42ch] text-soft">{current.rest}</p>
        </div>
      </div>
    </section>
  )
}

function Rest() {
  const r = useCopy().rest
  const [active, setActive] = useState(r.groups[0].items[0])
  return (
    <section aria-labelledby="rest-title" className="mt-[clamp(120px,14vw,220px)] bg-step px-(--margin) py-[clamp(64px,8vw,120px)]">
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
            <p className="mt-4 lg:hidden">{group.sum}</p>
          </div>
        ))}
        <div aria-hidden className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-[12vh]">
            <p key={active[0]} className="step-in display text-[24px] leading-[1.15] font-semibold tracking-[-0.02em]">{active[0]}</p>
            <p key={active[1]} className="step-in mt-2">{active[1]}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Privacy() {
  const p = useCopy().privacy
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
  const t = useCopy()
  const o = t.open
  const h3 = 'display text-[24px] leading-[1.15] font-bold tracking-[-0.02em]'
  return (
    <section id="open" aria-labelledby="open-title" className={`${gap} px-(--margin)`}>
      <div className="grid gap-y-10 rounded-[24px] bg-step p-[clamp(24px,4vw,64px)] lg:grid-cols-12 lg:gap-x-10">
        {/* The title, and the icon whole under it: the motif once more, the size of the column's text beside it. */}
        <div className="flex flex-col gap-10 lg:col-span-6">
          <h2 id="open-title" {...rise(0)} className={`${h2} max-w-[14ch]`}>{o.title}</h2>
          <img {...rise(1)} src="/icon.svg" alt={o.icon} width={1024} height={1024} loading="lazy" className="hidden w-[min(100%,360px)] sm:block lg:mt-auto" />
        </div>
        <div className="grid content-start gap-12 lg:col-span-5 lg:col-start-8">
          <div {...rise(1)}>
            <h3 className={h3}>{o.blocks[0].title}</h3>
            <p className="mt-3">{o.blocks[0].text}</p>
            <div className="mt-6">
              <Button href={REPO} icon={<StarIcon />}>{t.starOnGitHub}</Button>
            </div>
          </div>
          <div {...rise(2)}>
            <h3 className={h3}>{o.blocks[1].title}</h3>
            <p className="mt-3">{o.blocks[1].text}</p>
            <ul className="mt-5 flex flex-wrap gap-3">
              <li><Button href={ISSUES} size="md" quiet>{o.issues}</Button></li>
              <li><Button href={DISCUSSIONS} size="md" quiet>{o.discussions}</Button></li>
              <li><Button href={CONTRIBUTING} size="md" quiet>{o.contributing}</Button></li>
            </ul>
          </div>
          <div {...rise(3)}>
            <h3 className={h3}>{o.next}</h3>
            <ul className="mt-3 grid gap-2 text-soft">
              {o.roadmap.map((item) => (
                <li key={item} className="flex gap-3 before:mt-[.6em] before:size-2 before:shrink-0 before:rounded-[2px] before:bg-current">{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

function Get() {
  const { ways: g, paths: { docs } } = useCopy()
  const h3 = 'font-semibold'
  return (
    <section id="download" aria-labelledby="download-title" className="mt-[clamp(120px,14vw,220px)] bg-cream text-ink">
      {/* The whole band is the download link: the word is the button. */}
      <a href={DOWNLOAD} className="download @container block px-(--margin) pt-[clamp(20px,2.4vw,32px)] pb-[clamp(12px,1.6vw,24px)] no-underline">
        <span className="flex items-start justify-between gap-6">
          <span className="max-w-[46ch]">{g.sentence}</span>
          <ArrowIcon className="size-[clamp(32px,3.4vw,48px)] shrink-0 transition-transform duration-200" />
        </span>
        <h2 id="download-title" className="display mt-[clamp(56px,10vw,160px)] leading-[.78] font-extrabold tracking-[-0.05em] whitespace-nowrap [font-stretch:112%]" style={{ fontSize: `calc(100cqw / ${g.fit})` }}>
          {g.word}
        </h2>
      </a>
      <div className="px-(--margin) pt-[clamp(48px,6vw,96px)] pb-[clamp(64px,8vw,128px)]">
        <h3 {...rise(0)} className="display text-[24px] leading-[1.15] font-bold tracking-[-0.02em]">{g.others}</h3>
        <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-3 [&>*]:min-w-0">
          <div {...rise(1)}>
            <h4 className={h3}>{g.releases.title}</h4>
            <p className="mt-2">{g.releases.text}</p>
            <div className="mt-4">
              <Button href={RELEASES} size="md" dark>{g.releases.link}</Button>
            </div>
          </div>
          <div {...rise(2)}>
            <h4 className={h3}>{g.source.title}</h4>
            <p className="mt-2">{g.source.text}</p>
            <pre className="mt-3 overflow-x-auto rounded-[14px] bg-ink px-4 py-3 text-[14px] leading-[1.7] text-cream"><code>{`git clone ${REPO}\ncd rustart\nnpm install\nnpm run tauri build`}</code></pre>
          </div>
          <div {...rise(3)}>
            <h4 className={h3}>{g.unsigned.title}</h4>
            <p className="mt-2">{g.unsigned.text}</p>
            <a href={`${docs}getting-started/`} className="link mt-3 inline-block font-semibold">{g.unsigned.link}</a>
          </div>
        </div>
      </div>
    </section>
  )
}
