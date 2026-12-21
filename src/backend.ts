import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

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

/** A program running now, and whether it's closed during games (Rust: `session::Program`). */
export type Program = { path: string; name: string; memory: number; close: boolean }
export type Ended = { game: string; started: boolean; minutes: number; reopened: string[] }

export const programs = () => invoke<Program[]>('programs')
export const setClose = (program: Program, close: boolean) => invoke('set_close', { path: program.path, close })

/** Closes the chosen programs, then launches the game through its store. Returns the programs that refused to close. */
export async function launch(game: Game, onStep: (step: string) => void) {
  const { refused } = await invoke<{ closed: string[]; refused: string[] }>('play', { id: game.id })
  onStep(`Ouverture avec ${game.store}`)
  return refused
}

export const quitGame = () => invoke('quit_game')
/** How the last game ended, once: set when the window comes back after a game. */
export const lastSession = () => invoke<Ended | null>('last_session')
/** The game ended while the window was still open (it never started, or the user gave up waiting). */
export const onSessionEnded = (handler: (ended: Ended) => void) => listen<Ended>('session-ended', (event) => handler(event.payload))
