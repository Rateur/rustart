import { Settings01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

import { lastSession, onSessionEnded, onUpdateInstalling, programs as runningPrograms, setClose, type Ended, type Game, type Palette, type Program } from '@/backend'
import { Backdrop } from '@/components/Backdrop'
import { LateGlass } from '@/components/LateGlass'
import { GlassButton, setGlassTempo } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { PadHints } from '@/components/PadHints'
import { QuitButton } from '@/components/QuitButton'
import { Tabs } from '@/components/Tabs'
import { t } from '@/i18n'
import { refreshGlass, setTint } from '@/glass'
import { isPad, useNavigation } from '@/navigation'
import { notify } from '@/notify'
import { Home, NoGames } from '@/screens/Home'
import { Launchers } from '@/screens/Launchers'
import { Library } from '@/screens/Library'
import { Playing } from '@/screens/Playing'
import { Settings } from '@/screens/Settings'
import { useLibrary } from '@/useLibrary'

setGlassTempo('quick')

type Tab = 'home' | 'library' | 'launchers'
type View = Tab | 'settings' | 'playing'

const TABS: Tab[] = ['home', 'library', 'launchers']

/** Rustart's own colours, with no game at all; a game whose art can't be read gets Rust's `Palette::default`. */
const INK: Palette = { deep: '#0B0B0F', c1: '#2A2A33', c2: '#1B1B22', s2: '#3A3A44', light: '#F4F1EA', mesh: ['#0b0b0f', '#4a2414', '#1d2233', '#2c1a12'] }

export default function App({ library }: { library: Game[] }) {
  const [view, setView] = useState<View>('home')
  const { games, unlocked, setUnlocked, game, select, hide, show, favorite, addRest, refresh } = useLibrary(library)
  const colors = game ?? INK
  const [programs, setPrograms] = useState<Program[]>([])
  const [quitOpen, setQuitOpen] = useState(false)

  // Nothing moves during a game: its screen only offers to quit it.
  const input = useNavigation({
    onTab: (step) =>
      setView((now) => {
        if (now === 'playing') return now
        const at = TABS.indexOf(now as Tab)
        // Settings isn't a tab: after it comes the first one, before it the last.
        if (at < 0) return TABS.at(step > 0 ? 0 : -1)!
        return TABS.at((at + step) % TABS.length)!
      }),
    // Back from the home screen offers to quit, as on a console; from anywhere else it goes home.
    onBack: () => {
      if (view === 'home') setQuitOpen(true)
      else if (view !== 'playing') setView('home')
    },
    onMenu: () => {
      if (view !== 'playing') setQuitOpen(true)
    },
  })

  // The page takes the shown game's colours once its art has faded in (Backdrop); with no game, Rustart's own.
  useEffect(() => {
    if (!game) setTint(INK)
  }, [game])
  // Another screen now lies under the glass. Home asks for it itself, once its art has faded in.
  useEffect(() => {
    if (view !== 'home') refreshGlass()
  }, [view])

  const open = (picked: Game) => {
    flushSync(() => {
      select(picked)
      setView('home')
    })
    // The game is chosen: confirming again plays it.
    document.querySelector<HTMLElement>('[data-play]')?.focus()
  }
  const refreshPrograms = () => runningPrograms().then(setPrograms)
  const toggleProgram = (program: Program, close: boolean) => {
    setPrograms((now) => now.map((one) => (one.path === program.path ? { ...one, close } : one)))
    setClose(program, close)
  }

  // After a game, the window comes back on its own: say how it went, once.
  useEffect(() => {
    const report = (ended: Ended | null) => {
      if (!ended) return
      setView('home')
      if (ended.started) notify('success', t.sessionEnded(ended.game, ended.minutes, ended.reopened))
      else notify('info', t.neverStarted(ended.game, ended.reopened))
    }
    lastSession().then(report)
    refreshPrograms()
    addRest()
    const listening = [onSessionEnded(report), onUpdateInstalling((version) => toast.info(t.updating(version)))]
    addEventListener('focus', refresh)
    return () => {
      removeEventListener('focus', refresh)
      for (const unlisten of listening) void unlisten.then((stop) => stop())
    }
  }, [])

  return (
    <div className="relative h-full overflow-clip" style={{ background: colors.deep }}>
      {view === 'library' ? (
        <Library colors={colors} games={games} unlocked={unlocked} onUnlock={setUnlocked} onOpen={open} />
      ) : view === 'launchers' ? (
        <Launchers colors={colors} games={games} onGame={open} />
      ) : view === 'settings' ? (
        <Settings colors={colors} />
      ) : !game ? (
        <NoGames onLaunchers={() => setView('launchers')} />
      ) : (
        <>
          <Backdrop game={game} />
          {view === 'home' ? (
            <Home
              game={game}
              games={games}
              hidden={!!unlocked?.some((one) => one.id === game.id)}
              onHide={() => hide(game)}
              onShow={() => show(game)}
              onFavorite={(value) => favorite(game, value)}
              onPick={select}
              programs={programs}
              onProgram={toggleProgram}
              onPrograms={refreshPrograms}
              onPlaying={() => setView('playing')}
            />
          ) : (
            <Playing game={game} />
          )}
        </>
      )}
      {view !== 'playing' && (
        <nav className="absolute inset-x-0 top-7 z-20 flex justify-center">
          <LateGlass>
            <Tabs
              aria-label={t.navigation}
              value={view}
              onValueChange={(next) => setView(next as View)}
              options={TABS.map((value) => ({ value, label: t[value] }))}
            />
          </LateGlass>
        </nav>
      )}
      {view !== 'playing' && (
        <div className="absolute top-7 right-gutter z-20 flex gap-3">
          <LateGlass>
            <GlassButton
              size="lg"
              data-glass-fill=""
              className="w-12 bg-(--glass-tint)! px-0!"
              icon={<HugeiconsIcon icon={Settings01Icon} />}
              aria-label={t.settings}
              aria-current={view === 'settings' ? 'page' : undefined}
              onClick={() => setView('settings')}
            />
            <QuitButton open={quitOpen} onOpenChange={setQuitOpen} />
          </LateGlass>
        </div>
      )}
      {isPad(input) && view !== 'playing' && <PadHints pad={input} />}
      <GlassToaster offset={96} aria-label={t.notifications} labels={{ less: t.showLess, clear: t.clearAll }} />
    </div>
  )
}
