// The launcher, working, at the size of a window in the page: its home with the shelf, its library, a game being
// played. Same glass, same tabs, same layout as src/screens/, measured on this box (cqw) instead of the screen.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { Ambient } from '@/components/Ambient'

import { useCopy } from './copy'
import { art, cardHeight, covers, games, heroes, type Game } from './games'
import { GlassActionButton, GlassButton, Tabs } from './glass'

type View = 'home' | 'library' | 'playing'

/** Resolves after `ms`; never once `life` has ended, its timer cleared: what was to follow never comes. */
const wait = (ms: number, life: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (life.aborted) return
    const timer = setTimeout(resolve, ms)
    life.addEventListener('abort', () => clearTimeout(timer), { once: true })
  })

/** The life of a screen, for its waits: it ends when the screen goes (another tab, the page left) or `key` changes.
 * Read it as an action starts, so a later life never carries an earlier action on. */
function useLife(key?: unknown) {
  const life = useRef(new AbortController())
  useEffect(() => {
    const now = new AbortController()
    life.current = now
    return () => now.abort()
  }, [key])
  return () => life.current.signal
}
// The programs the preview pretends to close, as ticked in the app's list.
export const CLOSED = ['Wallpaper Engine', 'Discord']

export const tint = (game: Game) => ({ '--glass-tint': `color-mix(in srgb, ${game.c2} 75%, ${game.deep})` }) as CSSProperties

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l11.3-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8Z" />
  </svg>
)

/** The game's art over the whole box, darkened at the bottom for the text, as the app's Backdrop. */
function Backdrop({ game }: { game: Game }) {
  // The art on screen when the page is drawn is its largest picture: fetched first, and not faded in.
  const [first] = useState(game)
  const [shown, setShown] = useState([game])
  if (shown[shown.length - 1] !== game) setShown([shown[shown.length - 1], game])
  return (
    <div aria-hidden className="absolute inset-0">
      {shown.map((one) => (
        <img
          key={one.id}
          src={art(one, 'hero')}
          {...heroes(one)}
          alt=""
          width={1600}
          height={900}
          fetchPriority={one === first ? 'high' : undefined}
          data-first-art={one === first ? '' : undefined}
          className={`absolute inset-0 size-full object-cover ${one === first ? '' : 'hero'}`}
          // The glass captured the page midway through the fade: it looks again at the end.
          onAnimationEnd={() => dispatchEvent(new Event('resize'))}
        />
      ))}
      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 30%, ${game.deep}00 68%)` }} />
    </div>
  )
}

export function Launcher({ game, onGame }: { game: Game; onGame: (game: Game) => void }) {
  const ui = useCopy().ui
  const [view, setView] = useState<View>('home')
  const [step, setStep] = useState('')
  const pick = (one: Game) => {
    setStep('')
    onGame(one)
  }
  return (
    <div data-ui className="@container relative isolate h-[min(150vw,640px)] overflow-clip rounded-[24px] text-white sm:h-auto sm:aspect-[4/3] lg:aspect-video" style={{ background: game.deep, ...tint(game) }}>
      {view === 'library' ? (
        <Library current={game} onOpen={(one) => { pick(one); setView('home') }} />
      ) : (
        <>
          <Backdrop game={game} />
          {view === 'home' ? (
            <Home game={game} step={step} onStep={setStep} onPick={pick} onPlaying={() => setView('playing')} />
          ) : (
            <Playing game={game} onEnd={(minutes) => { setStep(ui.ended(minutes, CLOSED)); setView('home') }} />
          )}
        </>
      )}
      {view !== 'playing' && (
        <div className="absolute inset-x-0 top-[clamp(12px,2cqw,28px)] z-20 flex justify-center">
          <Tabs aria-label={ui.screens} value={view} onValueChange={(next) => setView(next as View)} options={[{ value: 'home', label: ui.home }, { value: 'library', label: ui.library }]} />
        </div>
      )}
    </div>
  )
}

const pad = 'px-[clamp(16px,4.5cqw,72px)]'
const title = 'display font-bold leading-[1.02] tracking-[-0.035em] text-balance text-[clamp(30px,5.2cqw,76px)]'

type HomeProps = { game: Game; step: string; onStep: (step: string) => void; onPick: (game: Game) => void; onPlaying: () => void }

function Home({ game, step, onStep, onPick, onPlaying }: HomeProps) {
  const ui = useCopy().ui
  const recent = games.filter((one) => one.last)
  const shelf = recent.includes(game) ? recent : [game, ...recent.slice(0, 6)]
  // Another game picked, or another tab, and the launch under way stops where it is.
  const life = useLife(game)
  const play = async () => {
    const signal = life()
    for (const name of CLOSED) {
      onStep(ui.closing(name))
      await wait(450, signal)
    }
    onStep(ui.opening(game.store))
    await wait(650, signal)
    // The success shows a moment, then the game "has the screen".
    void wait(700, signal).then(onPlaying)
  }
  return (
    <div className={`absolute inset-0 flex flex-col justify-end gap-[clamp(20px,3.4cqw,44px)] ${pad} pb-[clamp(16px,3cqw,40px)]`}>
      <div>
        <p className={title}>{game.name}</p>
        <p role="status" className="mt-2 text-[clamp(15px,1.5cqw,20px)] text-white/85">{step || ui.facts(game.store, game.last && ui.days[game.last], game.installed)}</p>
        <div className="mt-[clamp(14px,2cqw,28px)] flex flex-wrap items-center gap-3">
          {game.installed ? (
            <GlassActionButton key={game.id} size="lg" material="tinted" className="bg-white text-[17px] text-black" icon={<PlayIcon />} pendingLabel={ui.preparing} successLabel={ui.started} onAction={play}>
              {ui.play}
            </GlassActionButton>
          ) : (
            <GlassButton size="lg" material="tinted" className="bg-white text-[17px] text-black" onClick={() => onStep(ui.installing(game.store))}>
              {ui.install(game.store)}
            </GlassButton>
          )}
        </div>
      </div>
      <div>
        <p className="display mb-[clamp(8px,1cqw,12px)] text-[clamp(17px,1.6cqw,22px)] font-semibold tracking-[-0.015em]">{ui.continue}</p>
        {/* The negative margin leaves room for the zoom and the focus ring. */}
        <div className="-m-3 flex gap-[clamp(8px,1.2cqw,16px)] overflow-x-auto p-3 [scrollbar-width:none]">
          {shelf.map((one) => (
            <button
              key={one.id}
              type="button"
              aria-label={one.name}
              aria-current={one === game}
              onClick={() => onPick(one)}
              className={`card relative isolate h-[clamp(64px,11cqw,168px)] min-w-[clamp(56px,8cqw,120px)] basis-0 cursor-pointer overflow-hidden rounded-[clamp(12px,1.6cqw,22px)] transition-[flex-grow,box-shadow] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${one === game ? 'grow-[2.1] shadow-[inset_0_0_0_3px_#fff]' : 'grow'}`}
            >
              <img src={art(one, 'card')} {...covers(one)} alt="" loading="lazy" width={450} height={cardHeight(one)} className={`absolute inset-0 -z-10 size-full object-cover transition-[filter] duration-200 ${one === game ? '' : 'brightness-90 hover:brightness-100'}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Library({ current, onOpen }: { current: Game; onOpen: (game: Game) => void }) {
  const ui = useCopy().ui
  const [filter, setFilter] = useState<'all' | 'installed'>('all')
  const shown = games.filter((game) => filter === 'all' || game.installed)
  return (
    <>
      <Ambient mesh={current.mesh} />
      <div className={`absolute inset-0 overflow-y-auto ${pad} pt-[clamp(72px,9cqw,112px)] pb-28 [scrollbar-width:none]`}>
        <p className="display mb-[clamp(16px,2cqw,28px)] text-[clamp(28px,3.2cqw,44px)] leading-tight font-bold tracking-[-0.03em]">{ui.library}</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(120px,15cqw,210px),1fr))] gap-x-[clamp(12px,1.8cqw,24px)] gap-y-[clamp(16px,2.4cqw,32px)]">
          {shown.map((game) => (
            <button key={game.id} type="button" onClick={() => onOpen(game)} className="card group cursor-pointer rounded-[20px] text-start">
              <span className="block overflow-hidden rounded-[20px]">
                <img src={art(game, 'card')} alt="" loading="lazy" width={450} height={cardHeight(game)} className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-focus-visible:scale-105" />
              </span>
              <span className="mt-2.5 block px-1 leading-snug">
                <span className="block truncate text-small font-semibold">{game.name}</span>
                <span className="block text-[14px] text-white/75">{game.installed ? game.store : `${game.store}, ${ui.notInstalled.toLowerCase()}`}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[clamp(12px,2cqw,28px)] z-20 flex justify-center">
        <Tabs aria-label={ui.filter} value={filter} onValueChange={(next) => setFilter(next as typeof filter)} options={[{ value: 'all', label: ui.all }, { value: 'installed', label: ui.installed }]} />
      </div>
    </>
  )
}

function Playing({ game, onEnd }: { game: Game; onEnd: (minutes: number) => void }) {
  const ui = useCopy().ui
  const [seconds, setSeconds] = useState(0)
  const [quitting, setQuitting] = useState(false)
  const life = useLife()
  useEffect(() => {
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <Centered>
      <p className={title}>{game.name}</p>
      <p className="max-w-[44ch] text-[clamp(15px,1.5cqw,20px)] text-white/85 tabular-nums">{ui.running(ui.clock(seconds))}</p>
      <GlassButton
        size="lg"
        className="text-[17px]"
        disabled={quitting}
        onClick={() => {
          setQuitting(true)
          void wait(600, life()).then(() => onEnd(Math.max(1, Math.round(seconds / 60))))
        }}
      >
        {quitting ? ui.quitting : ui.quit}
      </GlassButton>
    </Centered>
  )
}

export const Centered = ({ children }: { children: ReactNode }) => (
  <div className={`absolute inset-0 flex flex-col items-center justify-end gap-[clamp(12px,2cqw,24px)] ${pad} pb-[clamp(28px,7cqw,96px)] text-center`}>{children}</div>
)
