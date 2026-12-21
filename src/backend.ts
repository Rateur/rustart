import { convertFileSrc, invoke } from '@tauri-apps/api/core'

export type Game = {
  id: string
  name: string
  store: string
  installed: boolean
  lastPlayed: number
  /** « aujourd’hui », « le 3 décembre », ou vide si jamais joué. */
  last: string
  deep: string
  c1: string
  c2: string
  s2: string
  light: string
}

export type App = { id: string; name: string; frees: string; close: boolean }

const now = new Date()

function day(seconds: number) {
  if (!seconds) return ''
  const date = new Date(seconds * 1000)
  if (date.toDateString() === now.toDateString()) return 'aujourd’hui'
  const text = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
  return `le ${text.replace(/^1 /, '1er ')}`
}

const withDay = (games: Omit<Game, 'last'>[]): Game[] => games.map((game) => ({ ...game, last: day(game.lastPlayed) }))

// Les jeux installés et non masqués, du plus récemment joué au plus ancien.
export const library = withDay(await invoke('games'))

export const hasPassword = () => invoke<boolean>('has_password')
/** Les jeux masqués. Rejette « Mot de passe incorrect ». Sans mot de passe encore, celui-ci le devient. */
export const unlock = async (password: string) => withDay(await invoke('unlock', { password }))
export const setHidden = (game: Game, hidden: boolean) => invoke('set_hidden', { id: game.id, hidden })

/** `thumb` : le grand visuel réduit, pour les vignettes. */
export const art = (game: Game, kind: 'hero' | 'thumb' | 'card') => convertFileSrc(`${game.id}/${kind}`, 'art')

export const apps: App[] = [
  { id: 'wallpaper', name: 'Wallpaper Engine', frees: 'Carte graphique', close: true },
  { id: 'ollama', name: 'Ollama', frees: 'Mémoire vidéo', close: true },
  { id: 'rainmeter', name: 'Rainmeter', frees: 'Processeur', close: true },
  { id: 'bewidgets', name: 'BeWidgets', frees: 'Mémoire', close: true },
  { id: 'teams', name: 'Microsoft Teams', frees: 'Mémoire', close: true },
  { id: 'chrome', name: 'Google Chrome', frees: 'Mémoire', close: false },
  { id: 'discord', name: 'Discord', frees: 'Mémoire', close: false },
]

// shortcut: toClose est ignoré, rien n'est fermé avant l'étape 3.
export async function launch(game: Game, _toClose: App[], onStep: (step: string) => void) {
  onStep(`Ouverture avec ${game.store}`)
  await invoke('play', { id: game.id })
}
