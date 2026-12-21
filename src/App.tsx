import { useEffect, useState } from 'react'

import { lastSession, library, loadGames, loadMeta, onSessionEnded, programs as runningPrograms, setClose, setFavorite, setHidden, type Ended, type Game, type Program } from '@/backend'
import { Backdrop } from '@/components/Backdrop'
import { setGlassTempo } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { PadHints } from '@/components/PadHints'
import { Tabs } from '@/components/Tabs'
import { t } from '@/i18n'
import { useNavigation } from '@/navigation'
import { Home } from '@/screens/Home'
import { Launchers } from '@/screens/Launchers'
import { Library } from '@/screens/Library'
import { Playing } from '@/screens/Playing'

setGlassTempo('quick')

type Tab = 'home' | 'library' | 'launchers'
type View = Tab | 'playing'

const TABS: Tab[] = ['home', 'library', 'launchers']

const newest = (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name)

export default function App() {
  const [view, setView] = useState<View>('home')
  const [game, setGame] = useState(library[0])
  const [games, setGames] = useState(library)
  // The hidden games, while they're open with the password.
  const [unlocked, setUnlocked] = useState<Game[] | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])

  const pad = useNavigation({
    onTab: () => setView((now) => (now === 'playing' ? now : TABS[(TABS.indexOf(now) + 1) % TABS.length])),
    onBack: () => setView((now) => (now === 'playing' ? now : 'home')),
  })

  // The glass takes the game's tint. Set on <html>, every glass reads it at once.
  useEffect(() => {
    document.documentElement.style.setProperty('--glass-tint', `color-mix(in srgb, ${game.c2} 75%, ${game.deep})`)
  }, [game])

  const open = (picked: Game) => {
    setGame(picked)
    setView('home')
  }
  const hide = async (picked: Game) => {
    await setHidden(picked, true)
    const rest = games.filter((one) => one.id !== picked.id)
    setGames(rest)
    setUnlocked((now) => now && [...now, picked].sort(newest))
    if (rest[0]) setGame(rest[0])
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
    setGame(update)
  }
  // Genres come from the stores' catalogues after the library shows; the next read has them cached.
  const addMeta = () => loadMeta().then((meta) => setGames((now) => now.map((one) => ({ ...one, ...meta[one.id] }))))
  // A game installed while Rustart was in the background shows up when it comes back to the front.
  const refresh = async () => {
    const fresh = await loadGames()
    setGames(fresh)
    setGame((now) => fresh.find((one) => one.id === now.id) ?? now)
    addMeta()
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
    const unlisten = onSessionEnded(report)
    addEventListener('focus', refresh)
    return () => {
      removeEventListener('focus', refresh)
      void unlisten.then((stop) => stop())
    }
  }, [])

  return (
    <div className="relative h-full overflow-clip" style={{ background: game.deep }}>
      {view === 'library' ? (
        <Library current={game} games={games} unlocked={unlocked} onUnlock={setUnlocked} onOpen={open} />
      ) : view === 'launchers' ? (
        <Launchers current={game} games={games} />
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
      {pad && view !== 'playing' && <PadHints />}
      <GlassToaster aria-label="Notifications" labels={{ less: t.showLess, clear: t.clearAll }} />
    </div>
  )
}
