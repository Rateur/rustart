import { getVersion } from '@tauri-apps/api/app'
import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

import type { Mesh } from '@/components/Ambient'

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
  hasFolder: boolean
} & Palette

/** A game's colours, darkest to lightest, taken from its art, and the light behind its screens (Rust: `art::Palette`). */
export type Palette = { deep: string; c1: string; c2: string; s2: string; light: string; mesh: Mesh }

/** The user's choices (Rust: `settings::Settings`), as read at start; the setters below keep it current. */
export type Settings = { language: 'fr' | 'en' | null; glass: boolean; autoUpdate: boolean }

export const settings = await invoke<Settings>('settings')
/** The installed games that aren't hidden, most recently played first: read again whenever asked. */
export const loadGames = () => invoke<Game[]>('games')
/** The colours of the games whose art wasn't on this PC, once it is downloaded. */
export const loadColors = () => invoke<Record<string, Palette>>('colors')
/** Genres, asking the stores' catalogues for the games that don't have them on disk. */
export const loadMeta = () => invoke<Record<string, { genres: string[] }>>('meta')

export const setFavorite = (game: Game, favorite: boolean) => invoke('set_favorite', { id: game.id, favorite })
export const openFolder = (game: Game) => invoke('open_folder', { id: game.id })

/** A store installed on this PC (Rust: `launchers::Launcher`). */
export type Launcher = { id: string; name: string; store: string | null }
export const launchers = () => invoke<Launcher[]>('launchers')
export const openLauncher = (launcher: Launcher) => invoke('open_launcher', { id: launcher.id })
/** The store's icon, drawn by Windows as in Explorer. */
export const launcherIcon = (launcher: Launcher) => convertFileSrc(`launcher-${launcher.id}/icon`, 'art')

export const hasPassword = () => invoke<boolean>('has_password')
/** The hidden games. Rejects with an error code (`wrong-password`). With no password yet, this one becomes it. */
export const unlock = (password: string) => invoke<Game[]>('unlock', { password })
export const setHidden = (game: Game, hidden: boolean) => invoke('set_hidden', { id: game.id, hidden })

/** `thumb`: the hero art, shrunk for thumbnails; `card-small`: the cover, for most screens. Show it with `crossOrigin="anonymous"`: the glass reads its pixels,
 * and would otherwise fetch and decode a second copy. */
export const art = (game: Game, kind: 'hero' | 'thumb' | 'card' | 'card-small') => convertFileSrc(`${game.id}/${kind}`, 'art')

/** A program running now, and whether it's closed during games (Rust: `session::Program`). */
export type Program = { path: string; name: string; memory: number; close: boolean }
export type Ended = { game: string; started: boolean; minutes: number; reopened: string[] }

export const programs = () => invoke<Program[]>('programs')
export const setClose = (program: Program, close: boolean) => invoke('set_close', { path: program.path, close })

/** Closes the chosen programs, then launches the game through its store. Returns the programs that refused to close. */
export async function launch(game: Game) {
  const { refused } = await invoke<{ refused: string[] }>('play', { id: game.id })
  return refused
}

export const quitGame = () => invoke('quit_game')
/** How the last game ended, once: set when the window comes back after a game. */
export const lastSession = () => invoke<Ended | null>('last_session')
/** The game ended while the window was still open (it never started, or the user gave up waiting). */
export const onSessionEnded = (handler: (ended: Ended) => void) => listen<Ended>('session-ended', (event) => handler(event.payload))

export const changePassword = (current: string, next: string) => invoke('change_password', { current, next })
export const setLanguage = (language: 'fr' | 'en' | null) => invoke('set_language', { language }).then(() => void (settings.language = language))
export const setGlass = (glass: boolean) => invoke('set_glass', { glass }).then(() => void (settings.glass = glass))
export const setAutoUpdate = (on: boolean) => invoke('set_auto_update', { on }).then(() => void (settings.autoUpdate = on))
export const autostart = () => invoke<boolean>('autostart')
export const setAutostart = (on: boolean) => invoke('set_autostart', { on })
/** Whether the Microsoft Store installed this Rustart, and updates it. */
export const fromStore = () => invoke<boolean>('from_store')

/** A fixed drive with its space and the games on it, biggest first (Rust: `DriveUse`). */
export type Drive = { letter: string; label: string; free: number; total: number; games: { id: string; name: string; size: number | null }[] }
export const storage = () => invoke<Drive[]>('storage')

export const quit = () => invoke('quit')
export const version = () => getVersion()
/** The newer version on GitHub, or null when Rustart is up to date. */
export const updateCheck = () => invoke<string | null>('update_check')
/** Downloads and installs it: Rustart says so (`onUpdateInstalling`), closes and starts again. */
export const updateInstall = () => invoke('update_install')
/** Rustart is about to close to install this version, found at start or asked for in the settings. */
export const onUpdateInstalling = (handler: (version: string) => void) => listen<string>('update-installing', (event) => handler(event.payload))
export const openLink = (which: 'site' | 'code' | 'releases') => invoke('open_link', { which })

