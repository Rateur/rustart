// What happens around a game, in four steps shown as pictures of the launcher: the programs it closes, the launch, the
// game playing, the end.

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { useCopy } from '../copy'
import { art, games, heroes, type Game } from '../games'
import { GlassButton, GlassCard, Switch, Tabs } from '../glass'
import { CLOSED, Centered, tint } from '../Launcher'
import { rise } from './rise'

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

/** The game's name on the launcher's screens, as the app sets it. */
const NAME = 'display text-[clamp(30px,3vw,44px)] leading-none font-bold tracking-[-0.035em]'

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

export function Playing() {
  const t = useCopy()
  const p = t.playing
  const [picked, setStep] = useState<number>()
  const step = picked ?? 0
  const entrance = picked === undefined ? '' : 'step-in'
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
        <p className="mt-1 text-small leading-snug opacity-85">{p.programsHint}</p>
        <ul className="mt-3">
          {programs.map((one) => (
            <li key={one.name} className="flex h-11 items-center gap-3 text-small">
              <span className="min-w-0 flex-1 truncate font-medium">{one.name}</span>
              <span className="text-[13px] opacity-75 tabular-nums">{memory(one)}</span>
              {near ? <Switch checked={one.close} /> : <span className="inline-block h-7 w-16" />}
            </li>
          ))}
        </ul>
      </GlassCard>
    </div>,
    <div key="launch" className="mt-auto p-6 sm:p-8">
      <p className={NAME}>{game.name}</p>
      <p className="mt-2 text-white/85">{t.ui.opening(game.store)}</p>
      <GlassButton size="lg" material="tinted" className="mt-5 bg-white text-[17px] text-black" icon={<Spinner />}>{t.ui.preparing}</GlassButton>
    </div>,
    <div key="playing" className="relative min-h-[300px] flex-1">
      <Centered>
        <p className={NAME}>{game.name}</p>
        <p className="max-w-[40ch] text-small text-white/85">{t.ui.running(t.ui.clock(42 * 60 + 7))}</p>
        <GlassButton size="lg" className="text-[17px]">{t.ui.quit}</GlassButton>
      </Centered>
    </div>,
    <div key="ended" className="mt-auto p-5 sm:p-8">
      <GlassCard className="max-w-[23rem] rounded-[24px] px-5 py-4">
        <p className="font-semibold">{p.over}</p>
        <p className="text-small opacity-85">{t.ui.summary(game.name, 42, CLOSED)}</p>
      </GlassCard>
    </div>,
  ]
  const current = p.steps[step]
  return (
    <section ref={section} id="playing" aria-labelledby="playing-title" className="deferred pt-section px-(--margin)">
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
        <h2 id="playing-title" {...rise(0)} className="text-heading lg:col-span-4 lg:row-start-1">{p.title}</h2>
        <div {...rise(1)} className="min-w-0 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <div className="grid">
            {shots.map((shot, i) => (
              <Shot key={i} game={game} shown={i === step}>{shot}</Shot>
            ))}
          </div>
          {/* On the narrowest phones the four steps run past the screen: they scroll, from the first. */}
          <div data-ui className="mt-5 flex justify-center-safe overflow-x-auto [scrollbar-width:none]">
            <Tabs aria-label={p.stepsLabel} value={String(step)} onValueChange={(next) => setStep(Number(next))} options={p.steps.map((one, i) => ({ value: String(i), label: one.tab }))} />
          </div>
        </div>
        <div {...rise(2)} aria-live="polite" className="lg:col-span-4 lg:row-start-2 lg:self-end">
          <p key={step} className={`${entrance} display text-subtitle font-bold text-balance`}>{current.lead}</p>
          <p key={`${step}-rest`} className={`${entrance} mt-4 max-w-[42ch] text-soft`}>{current.rest}</p>
        </div>
      </div>
    </section>
  )
}
