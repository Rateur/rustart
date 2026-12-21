// Every word the interface shows, in English and French. A screen reads `t.play` or `t.closes(2)`: a missing
// translation is a type error, not a blank button. The language is the one chosen in the settings, else Windows'.

import { settings } from '@/backend'

const en = {
  locale: 'en-GB',
  home: 'Home',
  library: 'Library',
  launchers: 'Launchers',
  // Home
  play: 'Play',
  preparing: 'Getting ready',
  started: 'Here we go',
  openingWith: (store: string) => `Opening with ${store}`,
  hide: 'Hide',
  show: 'Show',
  installWith: (store: string) => `Install with ${store}`,
  installHint: (store: string, game: string) => ({ title: `Opening ${store}`, description: `${game} installs from ${store}.` }),
  continuePlaying: 'Continue',
  notInstalled: (store: string) => `${store}, not installed yet`,
  played: (store: string, when: string) => `${store}, played ${when}`,
  playtime: (time: string) => `${time} of play`,
  favorite: 'Favourite',
  addFavorite: 'Add to favourites',
  removeFavorite: 'Remove from favourites',
  openFolder: 'Open the game’s folder',
  today: 'today',
  onDate: (date: string) => `on ${date}`,
  stillOpen: (names: string[]) => ({ title: `Still open: ${names.join(', ')}`, description: 'They wouldn’t close, probably to keep your work.' }),
  // Programs closed during games
  closes: (count: number) => (count ? `Closes ${count} program${count > 1 ? 's' : ''}` : 'Closes nothing'),
  closeTitle: 'Close before playing',
  closeDescription: 'The programs running now, the heaviest first. Those you switch on close when a game starts and reopen when it ends.',
  done: 'Done',
  gigabytes: 'GB',
  megabytes: 'MB',
  // Hidden games
  hidden: (game: string) => ({ title: 'Game hidden', description: `${game} is now in Library, Hidden.` }),
  shown: (game: string) => ({ title: 'Game shown', description: `${game} is back in the library.` }),
  // Library
  filter: 'Filter',
  all: 'All',
  favorites: 'Favourites',
  hiddenGames: 'Hidden',
  genre: 'Genre',
  allGenres: 'All genres',
  genres: {
    action: 'Action',
    adventure: 'Adventure',
    rpg: 'RPG',
    strategy: 'Strategy',
    simulation: 'Simulation',
    sports: 'Sports',
    racing: 'Racing',
    indie: 'Indie',
    casual: 'Casual',
    puzzle: 'Puzzle',
    platformer: 'Platformer',
    shooter: 'Shooter',
    sandbox: 'Sandbox',
    horror: 'Horror',
    fighting: 'Fighting',
    multiplayer: 'Multiplayer',
  } as Record<string, string>,
  // Launchers
  launchersTitle: 'Your launchers',
  launchersHint: 'Install a game in its launcher: it shows up in your library on its own.',
  gamesCount: (count: number) => (count ? `${count} game${count > 1 ? 's' : ''} here` : 'No game installed yet'),
  store: 'Launcher',
  allStores: 'All launchers',
  search: 'Search',
  searchLabel: 'Search for a game',
  clear: 'Clear',
  toInstall: 'Not installed',
  noMatch: 'No game matches. Clear the search or change the filter.',
  noHidden: 'No hidden game. On the home screen, pick a game, then Hide.',
  // Password
  createPassword: 'Choose a password',
  createPasswordHint: 'It will be asked each time you open the hidden games.',
  enterPassword: 'Hidden games',
  enterPasswordHint: 'Enter the password to see them.',
  password: 'Password',
  confirmPassword: 'Confirm the password',
  cancel: 'Cancel',
  save: 'Save',
  open: 'Open',
  passwordsDiffer: 'The two passwords differ',
  // Playing
  launchedFor: (clock: string) => `Launched ${clock} ago. Rustart closes while you play and comes back when you’re done.`,
  clock: (minutes: number, seconds: number) => `${minutes} min ${String(seconds).padStart(2, '0')}`,
  quitGame: 'Quit the game',
  quitting: 'Closing…',
  sessionEnded: (game: string, minutes: number, reopened: string[]) => ({
    title: 'Game over',
    description: `${game}, ${minutes} min.${reopened.length ? ` Reopened: ${reopened.join(', ')}.` : ''}`,
  }),
  neverStarted: (game: string, reopened: string[]) => ({
    title: `${game} didn’t start`,
    description: `Rustart stopped waiting for it.${reopened.length ? ` Reopened: ${reopened.join(', ')}.` : ''}`,
  }),
  // Controller hints and notifications
  tab: 'Tab',
  select: 'Select',
  back: 'Back',
  showLess: 'Show less',
  clearAll: 'Clear all',
  // Errors sent by the Rust core, by code
  errors: {
    'wrong-password': 'Wrong password',
    'empty-password': 'The password is empty',
    'already-playing': 'A game is already running',
    'unknown-game': 'This game is no longer installed',
    'unknown-launcher': 'This launcher is no longer installed',
  } as Record<string, string>,
}

const fr: typeof en = {
  locale: 'fr-FR',
  home: 'Accueil',
  library: 'Bibliothèque',
  launchers: 'Launchers',
  play: 'Jouer',
  preparing: 'Préparation',
  started: 'C’est parti',
  openingWith: (store) => `Ouverture avec ${store}`,
  hide: 'Masquer',
  show: 'Afficher',
  installWith: (store) => `Installer avec ${store}`,
  installHint: (store, game) => ({ title: `Ouverture de ${store}`, description: `L’installation de ${game} se fait dans ${store}.` }),
  continuePlaying: 'Reprendre',
  notInstalled: (store) => `${store}, pas encore installé`,
  played: (store, when) => `${store}, joué ${when}`,
  playtime: (time) => `${time} de jeu`,
  favorite: 'Favori',
  addFavorite: 'Ajouter aux favoris',
  removeFavorite: 'Retirer des favoris',
  openFolder: 'Ouvrir le dossier du jeu',
  today: 'aujourd’hui',
  onDate: (date) => `le ${date.replace(/^1 /, '1er ')}`,
  stillOpen: (names) => ({
    title: `Resté${names.length > 1 ? 's' : ''} ouvert${names.length > 1 ? 's' : ''} : ${names.join(', ')}`,
    description: 'Ils n’ont pas voulu se fermer, sans doute pour garder ton travail.',
  }),
  closes: (count) => (count ? `Ferme ${count} programme${count > 1 ? 's' : ''}` : 'Ne ferme rien'),
  closeTitle: 'Fermer avant de jouer',
  closeDescription: 'Les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment au lancement et sont rouverts à la fin.',
  done: 'Terminé',
  gigabytes: 'Go',
  megabytes: 'Mo',
  hidden: (game) => ({ title: 'Jeu masqué', description: `${game} est rangé dans Bibliothèque, Masqués.` }),
  shown: (game) => ({ title: 'Jeu affiché', description: `${game} est de retour dans la bibliothèque.` }),
  filter: 'Filtrer',
  all: 'Tous',
  favorites: 'Favoris',
  hiddenGames: 'Masqués',
  genre: 'Genre',
  allGenres: 'Tous les genres',
  genres: {
    action: 'Action',
    adventure: 'Aventure',
    rpg: 'Jeu de rôle',
    strategy: 'Stratégie',
    simulation: 'Simulation',
    sports: 'Sport',
    racing: 'Course',
    indie: 'Indé',
    casual: 'Grand public',
    puzzle: 'Réflexion',
    platformer: 'Plateforme',
    shooter: 'Tir',
    sandbox: 'Bac à sable',
    horror: 'Horreur',
    fighting: 'Combat',
    multiplayer: 'Multijoueur',
  },
  launchersTitle: 'Tes launchers',
  launchersHint: 'Installe un jeu dans son launcher : il apparaît tout seul dans ta bibliothèque.',
  gamesCount: (count) => (count ? `${count} jeu${count > 1 ? 'x' : ''} ici` : 'Aucun jeu installé pour l’instant'),
  store: 'Launcher',
  allStores: 'Tous les launchers',
  search: 'Rechercher',
  searchLabel: 'Rechercher un jeu',
  clear: 'Effacer',
  toInstall: 'À installer',
  noMatch: 'Aucun jeu ne correspond. Efface la recherche ou change de filtre.',
  noHidden: 'Aucun jeu masqué. À l’accueil, choisis un jeu puis Masquer.',
  createPassword: 'Choisis un mot de passe',
  createPasswordHint: 'Il sera demandé à chaque ouverture des jeux masqués.',
  enterPassword: 'Jeux masqués',
  enterPasswordHint: 'Entre le mot de passe pour les voir.',
  password: 'Mot de passe',
  confirmPassword: 'Confirme le mot de passe',
  cancel: 'Annuler',
  save: 'Valider',
  open: 'Ouvrir',
  passwordsDiffer: 'Les deux mots de passe diffèrent',
  launchedFor: (clock) => `Lancé depuis ${clock}. Rustart se ferme pendant la partie et revient à la fin.`,
  clock: (minutes, seconds) => `${minutes} min ${String(seconds).padStart(2, '0')}`,
  quitGame: 'Quitter le jeu',
  quitting: 'Fermeture…',
  sessionEnded: (game, minutes, reopened) => ({
    title: 'Partie terminée',
    description: `${game}, ${minutes} min.${reopened.length ? ` Rouverts : ${reopened.join(', ')}.` : ''}`,
  }),
  neverStarted: (game, reopened) => ({
    title: `${game} ne s’est pas lancé`,
    description: `Rustart a cessé de l’attendre.${reopened.length ? ` Rouverts : ${reopened.join(', ')}.` : ''}`,
  }),
  tab: 'Onglet',
  select: 'Valider',
  back: 'Retour',
  showLess: 'Réduire',
  clearAll: 'Tout effacer',
  errors: {
    'wrong-password': 'Mot de passe incorrect',
    'empty-password': 'Le mot de passe est vide',
    'already-playing': 'Un jeu est déjà lancé',
    'unknown-game': 'Ce jeu n’est plus installé',
    'unknown-launcher': 'Ce launcher n’est plus installé',
  },
}

export const language: 'fr' | 'en' = (settings.language ?? navigator.language).startsWith('fr') ? 'fr' : 'en'
export const t = language === 'fr' ? fr : en
document.documentElement.lang = language

/** A message from the Rust core in the interface's words: its error code translated, else as it came. */
export const message = (error: unknown) => t.errors[String(error)] ?? String(error)

/** When a game was last played, in words: “today”, “on 3 December”, or empty if never. */
export function lastPlayed(seconds: number) {
  if (!seconds) return ''
  const date = new Date(seconds * 1000)
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return t.today
  return t.onDate(date.toLocaleDateString(t.locale, { day: 'numeric', month: 'long', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' }))
}

/** Memory in the unit people read: “1.2 GB”, “380 MB”. */
export const memory = (bytes: number) =>
  bytes >= 1e9 ? `${(bytes / 1e9).toLocaleString(t.locale, { maximumFractionDigits: 1 })} ${t.gigabytes}` : `${Math.round(bytes / 1e6)} ${t.megabytes}`

/** A duration of play: “45 min”, “12 h”. */
export const duration = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.round(minutes / 60).toLocaleString(t.locale)} h`)

/** A genre key in the interface's words; a genre no store shares stays as the store wrote it. */
export const genre = (key: string) => t.genres[key] ?? key.charAt(0).toUpperCase() + key.slice(1)
