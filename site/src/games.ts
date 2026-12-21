// The preview's library: well-known games from each store, with each store's own art (public/art, resized once to
// WebP) and the colours Rustart picks from it (src-tauri/src/art.rs, the same bands). Names and art belong to their
// publishers.

import type { Copy } from './copy'

export type Store = 'Steam' | 'Epic Games' | 'GOG' | 'Xbox' | 'Modrinth'

export type Game = {
  id: string
  name: string
  store: Store
  installed: boolean
  /** When it was last played, as a key of the copy's days; empty for a game not played lately. */
  last: '' | keyof Copy['ui']['days']
  deep: string
  c1: string
  c2: string
  light: string
}

// The first seven, played lately, fill the Continue shelf: one store after the other, so the mix shows at once.
export const games: Game[] = [
  { id: 'elden-ring', name: 'ELDEN RING', store: 'Steam', installed: true, last: 'today', deep: '#061918', c2: '#0d2d2e', c1: '#1a3e3b', light: '#bf955d' },
  { id: 'fortnite', name: 'Fortnite', store: 'Epic Games', installed: true, last: 'today', deep: '#3b026c', c2: '#8816ca', c1: '#bb39d4', light: '#ffffff' },
  { id: 'cyberpunk-2077', name: 'Cyberpunk 2077', store: 'GOG', installed: true, last: 'yesterday', deep: '#241b10', c2: '#595501', c1: '#f0e900', light: '#fdfb00' },
  { id: 'forza-horizon-5', name: 'Forza Horizon 5', store: 'Xbox', installed: true, last: 'yesterday', deep: '#2d1810', c2: '#654c3b', c1: '#8c937d', light: '#e8f5f9' },
  { id: 'fabulously-optimized', name: 'Fabulously Optimized', store: 'Modrinth', installed: true, last: 'sunday', deep: '#191934', c2: '#21273c', c1: '#3a5d58', light: '#81cc61' },
  { id: 'baldurs-gate-3', name: 'Baldur’s Gate 3', store: 'Steam', installed: true, last: 'dec10', deep: '#111d2d', c2: '#23405d', c1: '#2e5778', light: '#57abce' },
  { id: 'alan-wake-2', name: 'Alan Wake 2', store: 'Epic Games', installed: true, last: 'dec3', deep: '#1e131b', c2: '#39141d', c1: '#54131f', light: '#81847a' },
  { id: 'counter-strike-2', name: 'Counter-Strike 2', store: 'Steam', installed: true, last: '', deep: '#2d1906', c2: '#814907', c1: '#e38515', light: '#dad9d9' },
  { id: 'the-witcher-3', name: 'The Witcher 3: Wild Hunt', store: 'GOG', installed: true, last: '', deep: '#231a1b', c2: '#485253', c1: '#c7e0db', light: '#ecfbfa' },
  { id: 'halo-infinite', name: 'Halo Infinite', store: 'Xbox', installed: true, last: '', deep: '#181d1b', c2: '#4a4a4d', c1: '#615b5c', light: '#a88766' },
  { id: 'rocket-league', name: 'Rocket League', store: 'Epic Games', installed: true, last: '', deep: '#3a1318', c2: '#5b4c57', c1: '#7a7a89', light: '#c9f5f8' },
  { id: 'hades-ii', name: 'Hades II', store: 'Steam', installed: true, last: '', deep: '#04080d', c2: '#091417', c1: '#102625', light: '#507962' },
  { id: 'disco-elysium', name: 'Disco Elysium', store: 'GOG', installed: true, last: '', deep: '#251a15', c2: '#714a2e', c1: '#996a48', light: '#e8dabb' },
  { id: 'clair-obscur', name: 'Clair Obscur: Expedition 33', store: 'Steam', installed: true, last: '', deep: '#141413', c2: '#3f3e37', c1: '#6a6355', light: '#cdc0a0' },
  { id: 'starfield', name: 'Starfield', store: 'Xbox', installed: false, last: '', deep: '#111923', c2: '#353d4a', c1: '#534c51', light: '#cabf92' },
]

export const art = (game: Game, kind: 'hero' | 'card') => `/art/${game.id}-${kind}.webp`
/** Each card's own proportions, as stored: the stores' covers are 2:3, Epic's 3:4. */
export const cardHeight = (game: Game) => (game.id === 'alan-wake-2' || game.id === 'fortnite' ? 600 : 675)
