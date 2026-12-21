import { CloudDownloadIcon, PlayIcon, Search01Icon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type FormEvent } from 'react'

import { art, hasPassword, lastSession, launch, library, onSessionEnded, programs as runningPrograms, quitGame, setClose, setHidden, unlock, type Ended, type Game, type Program } from '@/backend'
import { GlassActionButton, GlassButton, GlassCard, GlassTabs, setGlassTempo, type GlassTabsProps } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { useNavigation } from '@/navigation'

setGlassTempo('quick')

type View = 'home' | 'library' | 'playing'
type Filter = 'all' | 'installed' | 'hidden'

const newest = (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name)

export default function App() {
  const [view, setView] = useState<View>('home')
  const [game, setGame] = useState(library[0])
  const [games, setGames] = useState(library)
  // Les jeux masqués, le temps qu'ils sont ouverts avec le mot de passe.
  const [unlocked, setUnlocked] = useState<Game[] | null>(null)
  const [programs, setPrograms] = useState<Program[]>([])

  const pad = useNavigation({
    onTab: () => setView((now) => (now === 'home' ? 'library' : now === 'library' ? 'home' : now)),
    onBack: () => setView((now) => (now === 'library' ? 'home' : now)),
  })

  // Le verre prend la teinte du jeu. Posée sur <html>, la teinte est relue par tous les verres à la fois.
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

const hints = [
  { label: 'Valider', shape: <path d="M8 8l8 8M16 8l-8 8" /> },
  { label: 'Retour', shape: <circle cx="12" cy="12" r="5" /> },
]

function PadHints() {
  return (
    <div aria-hidden className="absolute top-7 right-[clamp(20px,5vw,80px)] z-20">
      <GlassCard className="flex h-12 items-center gap-5 rounded-full px-5 text-[15px] font-medium" tint={0.5} blur={8}>
        <span><b className="font-semibold">L1 R1</b> Onglet</span>
        {hints.map(({ label, shape }) => (
          <span key={label} className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="size-6 rounded-full bg-white/20">{shape}</svg>
            {label}
          </span>
        ))}
      </GlassCard>
    </div>
  )
}

/** Les onglets posés sur un verre dépoli : seuls, ils se liraient mal au-dessus des jaquettes. */
function Tabs(props: GlassTabsProps<string>) {
  return (
    <GlassCard className="rounded-full" tint={0.5} blur={8}>
      <GlassTabs {...props} size="lg" className="bg-transparent! [&_label]:text-white! [&_button]:text-white!" highlightClassName="bg-white/25" />
    </GlassCard>
  )
}

/** Le visuel plein écran. Le précédent reste dessous le temps du fondu, et le verre relit la page à la fin (il l'a photographiée en cours de route). */
function Backdrop({ game }: { game: Game }) {
  const [shown, setShown] = useState([game])
  if (shown[shown.length - 1] !== game) setShown([shown[shown.length - 1], game])
  return (
    <div aria-hidden className="absolute inset-0">
      {shown.map((one) => (
        <img key={one.id} src={art(one, 'hero')} alt="" className="hero absolute inset-0 size-full object-cover" onAnimationEnd={() => dispatchEvent(new Event('resize'))} />
      ))}
      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 30%, ${game.deep}00 68%)` }} />
    </div>
  )
}

type HomeProps = {
  game: Game
  games: Game[]
  hidden: boolean
  onHide: () => void
  onShow: () => void
  onPick: (game: Game) => void
  programs: Program[]
  onProgram: (program: Program, close: boolean) => void
  onPrograms: () => void
  onPlaying: () => void
}

function Home({ game, games, hidden, onHide, onShow, onPick, programs, onProgram, onPrograms, onPlaying }: HomeProps) {
  const [step, setStep] = useState('')
  const toClose = programs.filter((program) => program.close)
  const recent = games.filter((one) => one.last).slice(0, 7)
  const shelf = recent.includes(game) ? recent : [game, ...recent.slice(0, 6)]
  const facts = !game.installed ? `${game.store}, pas encore installé` : game.last ? `${game.store}, joué ${game.last}` : game.store

  return (
    <main className="absolute inset-0 flex flex-col justify-end gap-10 px-[clamp(20px,5vw,80px)] pb-10">
      <section>
        <h1 className="max-w-[15em] text-[clamp(40px,5.4vw,84px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">{game.name}</h1>
        <p role="status" className="mt-3 text-xl text-white/85">{step || facts}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          {game.installed ? (
            <>
              <GlassActionButton
                data-play=""
                key={game.id}
                size="lg"
                material="tinted"
                className="bg-white text-[17px] text-black"
                icon={<HugeiconsIcon icon={PlayIcon} />}
                pendingLabel="Préparation"
                successLabel="C’est parti"
                onAction={async () => {
                  const refused = await launch(game, setStep)
                  if (refused.length) toast.info(`Resté${refused.length > 1 ? 's' : ''} ouvert${refused.length > 1 ? 's' : ''} : ${refused.join(', ')}`, { description: 'Ils n’ont pas voulu se fermer, sans doute pour garder ton travail.' })
                }}
                sweep={{ from: 'center', colors: [game.deep, game.c1, game.s2, game.light], change: onPlaying }}
              >
                Jouer
              </GlassActionButton>
              <Programs programs={programs} onChange={onProgram} onOpen={onPrograms} count={toClose.length} />
              <GlassButton
                size="lg"
                data-glass-fill=""
                className="bg-(--glass-tint)! text-[17px]"
                icon={<HugeiconsIcon icon={hidden ? ViewIcon : ViewOffSlashIcon} />}
                onClick={hidden ? onShow : onHide}
              >
                {hidden ? 'Afficher' : 'Masquer'}
              </GlassButton>
            </>
          ) : (
            <GlassButton
              data-play=""
              size="lg"
              material="tinted"
              className="bg-white text-[17px] text-black"
              icon={<HugeiconsIcon icon={CloudDownloadIcon} />}
              onClick={() => toast.info(`Ouverture de ${game.store}`, { description: `L’installation de ${game.name} se fait dans ${game.store}.` })}
            >
              Installer avec {game.store}
            </GlassButton>
          )}
        </div>
      </section>

      <section aria-label="Reprendre">
        <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.015em]">Reprendre</h2>
        {/* La marge négative laisse la place à l'agrandissement et au contour de focus. */}
        <div className="-m-3 flex gap-4 overflow-x-auto p-3 [scrollbar-width:none]">
          {shelf.map((one, i) => (
            <button
              key={one.id}
              type="button"
              data-first={i === 0 || undefined}
              aria-label={one.name}
              aria-current={one === game}
              onFocus={() => onPick(one)}
              // Le focus a déjà choisi le jeu : valider mène au bouton Jouer, pour ne rien lancer par erreur.
              onClick={() => document.querySelector<HTMLElement>('[data-play]')?.focus()}
              className={`card relative isolate h-[clamp(120px,20vh,176px)] min-w-[120px] basis-0 cursor-pointer overflow-hidden rounded-[22px] transition-[flex-grow,box-shadow] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${one === game ? 'grow-[2.1] shadow-[inset_0_0_0_3px_#fff]' : 'grow'}`}
            >
              <img src={art(one, 'thumb')} alt="" className={`absolute inset-0 -z-10 size-full object-cover ${one === game ? '' : 'brightness-90'}`} style={{ objectPosition: '68% 50%' }} />
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

const memory = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go` : `${Math.round(bytes / 1e6)} Mo`)

type ProgramsProps = { programs: Program[]; onChange: (program: Program, close: boolean) => void; onOpen: () => void; count: number }

function Programs({ programs, onChange, onOpen, count }: ProgramsProps) {
  return (
    <GlassPopover onOpenChange={(open) => open && onOpen()}>
      <GlassPopoverTrigger data-glass-fill="" className="bg-(--glass-tint)! text-[17px]">{count ? `Ferme ${count} programme${count > 1 ? 's' : ''}` : 'Ne ferme rien'}</GlassPopoverTrigger>
      <GlassPopoverContent className="w-[23rem] rounded-[30px] p-5">
        <GlassPopoverTitle className="text-lg">Fermer avant de jouer</GlassPopoverTitle>
        <GlassPopoverDescription>Les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment au lancement et sont rouverts à la fin.</GlassPopoverDescription>
        <ul className="my-3">
          {programs.map((program) => (
            <li key={program.path} className="flex h-11 items-center gap-3 text-[15px]">
              <span className="min-w-0 flex-1 truncate font-medium">{program.name}</span>
              <span className="text-[13px] opacity-75 tabular-nums">{memory(program.memory)}</span>
              <span aria-label={program.name} role="group">
                <Switch label="" color="#34c759" checked={program.close} onChange={(close) => onChange(program, close)} />
              </span>
            </li>
          ))}
        </ul>
        <GlassPopoverClose variant="solid">Terminé</GlassPopoverClose>
      </GlassPopoverContent>
    </GlassPopover>
  )
}

type LibraryProps = { current: Game; games: Game[]; unlocked: Game[] | null; onUnlock: (games: Game[] | null) => void; onOpen: (game: Game) => void }

function Library({ current, games: visible, unlocked, onUnlock, onOpen }: LibraryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [store, setStore] = useState<string | null>('all')
  const [query, setQuery] = useState('')
  const [asking, setAsking] = useState<'create' | 'enter' | null>(null)
  // Rouvrir la bibliothèque referme les jeux masqués : il faut redonner le mot de passe.
  useEffect(() => onUnlock(null), [onUnlock])
  const source = filter === 'hidden' ? (unlocked ?? []) : visible
  const stores = [...new Set(source.map((game) => game.store))]
  const games = source.filter(
    (game) =>
      (filter !== 'installed' || game.installed) &&
      (store === 'all' || game.store === store) &&
      game.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const pick = async (next: Filter) => {
    if (next !== 'hidden' || unlocked) return setFilter(next)
    setAsking((await hasPassword()) ? 'enter' : 'create')
  }
  return (
    <>
      <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-36 [scrollbar-width:none]" style={{ background: `linear-gradient(${current.c2}, ${current.deep} 70%)` }}>
        <h1 className="mb-7 text-[44px] leading-tight font-bold tracking-[-0.03em]">Bibliothèque</h1>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(150px,16vw,230px),1fr))] gap-x-6 gap-y-8">
          {games.map((game, i) => (
            <button key={game.id} type="button" data-first={i === 0 || undefined} onClick={() => onOpen(game)} className="card group cursor-pointer rounded-[24px] text-start">
              <span className="block overflow-hidden rounded-[24px]">
                <img src={art(game, 'card')} alt="" className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-focus-visible:scale-105" />
              </span>
              <span className="mt-3 flex items-start gap-2 px-1 leading-snug">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{game.name}</span>
                  <span className="block text-[14px] text-white/75">{game.store}</span>
                </span>
                {!game.installed && <HugeiconsIcon icon={CloudDownloadIcon} aria-label="À installer" className="mt-0.5 size-5 shrink-0" />}
              </span>
            </button>
          ))}
        </div>
        {games.length === 0 && (
          <p className="text-xl">{source.length ? 'Aucun jeu ne correspond. Efface la recherche ou change de filtre.' : 'Aucun jeu masqué. À l’accueil, choisis un jeu puis Masquer.'}</p>
        )}
      </main>
      <div className="absolute inset-x-0 bottom-7 z-20 flex flex-wrap items-end justify-center gap-3 px-5">
        <Tabs
          aria-label="Filtrer"
          value={filter}
          onValueChange={(next) => pick(next as Filter)}
          options={[{ value: 'all', label: 'Tous' }, { value: 'installed', label: 'Installés' }, { value: 'hidden', label: 'Masqués' }]}
        />
        <GlassSelect
          className="w-56"
          label={<span className="sr-only">Launcher</span>}
          value={store}
          onValueChange={setStore}
          options={[{ value: 'all', label: 'Tous les launchers' }, ...stores.map((name) => ({ value: name, label: name }))]}
        />
        <GlassInput size="lg" className="w-64" aria-label="Rechercher un jeu" placeholder="Rechercher" clearLabel="Effacer" start={<HugeiconsIcon icon={Search01Icon} className="size-5" />} value={query} onValueChange={(next) => setQuery(String(next))} />
      </div>
      <Unlock
        mode={asking}
        onClose={() => setAsking(null)}
        onUnlock={(games) => {
          onUnlock(games)
          setFilter('hidden')
        }}
      />
    </>
  )
}

/** Le mot de passe des jeux masqués : le choisir la première fois, puis le donner à chaque ouverture. */
function Unlock({ mode, onClose, onUnlock }: { mode: 'create' | 'enter' | null; onClose: () => void; onUnlock: (games: Game[]) => void }) {
  const create = mode === 'create'
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    if (create && password !== form.get('confirm')) return toast.error('Les deux mots de passe diffèrent')
    try {
      onUnlock(await unlock(password))
      onClose()
    } catch (error) {
      toast.error(String(error))
    }
  }
  return (
    <GlassDialog open={mode !== null} onOpenChange={(open) => open || onClose()}>
      <GlassDialogContent>
        <GlassDialogTitle>{create ? 'Choisis un mot de passe' : 'Jeux masqués'}</GlassDialogTitle>
        <GlassDialogDescription>{create ? 'Il sera demandé à chaque ouverture des jeux masqués.' : 'Entre le mot de passe pour les voir.'}</GlassDialogDescription>
        <form onSubmit={submit}>
          <div className="mt-4 flex flex-col gap-3">
            <GlassInput name="password" type="password" required autoFocus aria-label="Mot de passe" placeholder="Mot de passe" clearable={false} />
            {create && <GlassInput name="confirm" type="password" required aria-label="Confirme le mot de passe" placeholder="Confirme le mot de passe" clearable={false} />}
          </div>
          <GlassDialogFooter>
            <GlassDialogClose>Annuler</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid">
              {create ? 'Valider' : 'Ouvrir'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}

function Playing({ game }: { game: Game }) {
  const [quitting, setQuitting] = useState(false)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  const clock = `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')}`
  return (
    <main className="absolute inset-0 flex flex-col items-center justify-end gap-6 px-6 pb-24 text-center">
      <h1 className="text-[clamp(40px,5.4vw,84px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">{game.name}</h1>
      <p className="text-xl text-white/85 tabular-nums">Lancé depuis {clock}. Rustart se ferme pendant la partie et revient à la fin.</p>
      <GlassButton
        size="lg"
        className="text-[17px]"
        disabled={quitting}
        onClick={() => {
          setQuitting(true)
          quitGame()
        }}
      >
        {quitting ? 'Fermeture…' : 'Quitter le jeu'}
      </GlassButton>
    </main>
  )
}
