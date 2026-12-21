import { Settings01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'

import { lastSession, library, loadGames, loadMeta, onSessionEnded, onUpdateInstalling, programs as runningPrograms, setClose, setFavorite, setHidden, type Ended, type Game, type Palette, type Program } from '@/backend'
import { Backdrop } from '@/components/Backdrop'
import { GlassButton, setGlassTempo } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { PadHints } from '@/components/PadHints'
import { QuitButton } from '@/components/QuitButton'
import { Tabs } from '@/components/Tabs'
import { t } from '@/i18n'
import { refreshGlass, setTint } from '@/glass'
import { useNavigation } from '@/navigation'
import { Home, NoGames } from '@/screens/Home'
import { Launchers } from '@/screens/Launchers'
import { Library } from '@/screens/Library'
import { Playing } from '@/screens/Playing'
import { Settings } from '@/screens/Settings'

setGlassTempo('quick')

type Tab = 'home' | 'library' | 'launchers'
type View = Tab | 'settings' | 'playing'

const TABS: Tab[] = ['home', 'library', 'launchers']

/** Rustart's own colours, while there is no game to take them from. */
const INK: Palette = { deep: '#0B0B0F', c1: '#2A2A33', c2: '#1B1B22', s2: '#3A3A44', light: '#F4F1EA', mesh: ['#0b0b0f', '#4a2414', '#1d2233', '#2c1a12'] }

const newest = (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name)

export default function App() {
  const [view, setView] = useState<View>('home')
  // None on a PC with no game installed yet.
  const [game, setGame] = useState<Game | undefined>(library[0])
  const colors = game ?? INK
  const [games, setGames] = useState(library)
  // The hidden games, while they're open with the password.
  const [unlocked, setUnlocked] = useState<Game[] | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])
  const [quitOpen, setQuitOpen] = useState(false)

  // Nothing moves during a game: its screen only offers to quit it.
  const pad = useNavigation({
    onTab: () =>
      setView((now) => {
        if (now === 'playing') return now
        // From Settings, which isn't a tab, indexOf gives -1: the next tab is the first.
        return TABS[(TABS.indexOf(now as Tab) + 1) % TABS.length]
      }),
    // Back from the home screen offers to quit, as on a console; from anywhere else it goes home.
    onBack: () => {
      if (view === 'home') setQuitOpen(true)
      else if (view !== 'playing') setView('home')
    },
    onMenu: () => {
      if (view !== 'playing') setQuitOpen((open) => !open)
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
    setGame(picked)
    setView('home')
  }
  const hide = async (picked: Game) => {
    await setHidden(picked, true)
    const rest = games.filter((one) => one.id !== picked.id)
    setGames(rest)
    setUnlocked((now) => now && [...now, picked].sort(newest))
    setGame(rest[0])
    const { title, description } = t.hidden(picked.name)
    toast.success(title, { description })
  }
  const show = async (picked: Game) => {
    await setHidden(picked, false)
    setUnlocked((now) => now && now.filter((one) => one.id !== picked.id))
    setGames((now) => [...now, picked].sort(newest))
    const { title, description } = t.shown(picked.name)
    toast.success(title, { description })
  }
  const favorite = async (picked: Game, value: boolean) => {
    await setFavorite(picked, value)
    const update = (one: Game) => (one.id === picked.id ? { ...one, favorite: value } : one)
    setGames((now) => now.map(update))
    setUnlocked((now) => now && now.map(update))
    setGame((now) => now && update(now))
  }
  // Genres come from the stores' catalogues after the library shows; the next read has them cached.
  const addMeta = () => loadMeta().then((meta) => setGames((now) => now.map((one) => ({ ...one, ...meta[one.id] }))))
  // A game installed while Rustart was in the background shows up when it comes back to the front. One read at a
  // time: the window can get the focus twice in a row.
  const reading = useRef(false)
  const refresh = async () => {
    if (reading.current) return
    reading.current = true
    try {
      const fresh = await loadGames()
      setGames(fresh)
      setGame((now) => fresh.find((one) => one.id === now?.id) ?? now ?? fresh[0])
      addMeta()
    } finally {
      reading.current = false
    }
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
      if (ended.started) {
        const { title, description } = t.sessionEnded(ended.game, ended.minutes, ended.reopened)
        toast.success(title, { description })
      } else {
        const { title, description } = t.neverStarted(ended.game, ended.reopened)
        toast.info(title, { description })
      }
    }
    lastSession().then(report)
    refreshPrograms()
    addMeta()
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
              onPick={setGame}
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
          <Tabs
            aria-label="Navigation"
            value={view}
            onValueChange={(next) => setView(next as View)}
            options={TABS.map((value) => ({ value, label: t[value] }))}
          />
        </nav>
      )}
      {view !== 'playing' && (
        <div className="absolute top-7 right-[clamp(20px,5vw,80px)] z-20 flex gap-3">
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
        </div>
      )}
      {pad && view !== 'playing' && <PadHints />}
      <GlassToaster offset={96} aria-label="Notifications" labels={{ less: t.showLess, clear: t.clearAll }} />
    </div>
  )
}
