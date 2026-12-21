import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

export type Game = {
  id: string
  name: string
  store: string
  installed: boolean
  lastPlayed: number
  favorite: boolean
  /** Minutes played: what the store counted, plus what Rustart did. */
  playtime: number
  /** Genre keys shared by every store (`action`, `rpg`…). */
  genres: string[]
  developer: string | null
  /** Bytes on disk, when the store says. */
  size: number | null
  hasFolder: boolean
  deep: string
  c1: string
  c2: string
  s2: string
  light: string
}

/** The user's choices (Rust: `settings::Settings`). */
export type Settings = { close: string[]; language: 'fr' | 'en' | null }

export const settings = await invoke<Settings>('settings')
/** The installed games that aren't hidden, most recently played first: read again whenever asked. */
export const loadGames = () => invoke<Game[]>('games')
export const library = await loadGames()
/** Genres and studios, asking the stores' catalogues for the games that don't have them on disk. */
export const loadMeta = () => invoke<Record<string, { genres: string[]; developer: string | null }>>('meta')

export const setFavorite = (game: Game, favorite: boolean) => invoke('set_favorite', { id: game.id, favorite })
export const openFolder = (game: Game) => invoke('open_folder', { id: game.id })

/** A store installed on this PC (Rust: `launchers::Launcher`). */
export type Launcher = { id: string; name: string }
export const launchers = () => invoke<Launcher[]>('launchers')
export const openLauncher = (launcher: Launcher) => invoke('open_launcher', { id: launcher.id })
/** The store's icon, drawn by Windows as in Explorer. */
export const launcherIcon = (launcher: Launcher) => convertFileSrc(`launcher-${launcher.id}/icon`, 'art')

export const hasPassword = () => invoke<boolean>('has_password')
/** The hidden games. Rejects with an error code (`wrong-password`). With no password yet, this one becomes it. */
export const unlock = (password: string) => invoke<Game[]>('unlock', { password })
export const setHidden = (game: Game, hidden: boolean) => invoke('set_hidden', { id: game.id, hidden })

/** `thumb`: the hero art, shrunk for thumbnails. */
export const art = (game: Game, kind: 'hero' | 'thumb' | 'card') => convertFileSrc(`${game.id}/${kind}`, 'art')

/** A program running now, and whether it's closed during games (Rust: `session::Program`). */
export type Program = { path: string; name: string; memory: number; close: boolean }
export type Ended = { game: string; started: boolean; minutes: number; reopened: string[] }

export const programs = () => invoke<Program[]>('programs')
export const setClose = (program: Program, close: boolean) => invoke('set_close', { path: program.path, close })

/** Closes the chosen programs, then launches the game through its store. Returns the programs that refused to close. */
export async function launch(game: Game) {
  const { refused } = await invoke<{ closed: string[]; refused: string[] }>('play', { id: game.id })
  return refused
}

export const quitGame = () => invoke('quit_game')
/** How the last game ended, once: set when the window comes back after a game. */
export const lastSession = () => invoke<Ended | null>('last_session')
/** The game ended while the window was still open (it never started, or the user gave up waiting). */
export const onSessionEnded = (handler: (ended: Ended) => void) => listen<Ended>('session-ended', (event) => handler(event.payload))
