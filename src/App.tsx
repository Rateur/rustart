import { useEffect, useState } from 'react'

import { lastSession, library, onSessionEnded, programs as runningPrograms, setClose, setHidden, type Ended, type Game, type Program } from '@/backend'
import { Backdrop } from '@/components/Backdrop'
import { setGlassTempo } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { PadHints } from '@/components/PadHints'
import { Tabs } from '@/components/Tabs'
import { useNavigation } from '@/navigation'
import { Home } from '@/screens/Home'
import { Library } from '@/screens/Library'
import { Playing } from '@/screens/Playing'

setGlassTempo('quick')

type View = 'home' | 'library' | 'playing'

const newest = (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name)

export default function App() {
  const [view, setView] = useState<View>('home')
  const [game, setGame] = useState(library[0])
  const [games, setGames] = useState(library)
  // The hidden games, while they're open with the password.
  const [unlocked, setUnlocked] = useState<Game[] | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])

  const pad = useNavigation({
    onTab: () => setView((now) => (now === 'home' ? 'library' : now === 'library' ? 'home' : now)),
    onBack: () => setView((now) => (now === 'library' ? 'home' : now)),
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
    toast.success('Jeu masqué', { description: `${picked.name} est rangé dans Bibliothèque, Masqués.` })
  }
  const show = async (picked: Game) => {
    await setHidden(picked, false)
    setUnlocked((now) => now && now.filter((one) => one.id !== picked.id))
    setGames((now) => [...now, picked].sort(newest))
    toast.success('Jeu affiché', { description: `${picked.name} est de retour dans la bibliothèque.` })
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
      const reopened = ended.reopened.length ? ` Rouverts : ${ended.reopened.join(', ')}.` : ''
      if (ended.started) toast.success('Partie terminée', { description: `${ended.game}, ${ended.minutes} min.${reopened}` })
      else toast.info(`${ended.game} ne s’est pas lancé`, { description: `Rustart a cessé de l’attendre.${reopened}` })
    }
    lastSession().then(report)
    refreshPrograms()
    const unlisten = onSessionEnded(report)
    return () => void unlisten.then((stop) => stop())
  }, [])

  return (
    <div className="relative h-full overflow-clip" style={{ background: game.deep }}>
      {view === 'library' ? (
        <Library current={game} games={games} unlocked={unlocked} onUnlock={setUnlocked} onOpen={open} />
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
            options={[{ value: 'home', label: 'Accueil' }, { value: 'library', label: 'Bibliothèque' }]}
          />
        </nav>
      )}
      {pad && view !== 'playing' && <PadHints />}
      <GlassToaster aria-label="Notifications" labels={{ less: 'Réduire', clear: 'Tout effacer' }} />
    </div>
  )
}
