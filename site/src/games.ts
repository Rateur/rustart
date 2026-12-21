// The preview's library: well-known games from each store, with each store's own art (public/art, resized once to
// WebP), the colours Rustart picks from it (src-tauri/src/art.rs, the same bands), and the page's own: clusters of the
// art in OKLab, the vivid and plentiful first (ELDEN RING's set by eye, its gold over its teal). Names and art belong
// to their publishers.

import type { Copy } from './copy'

export type Store = 'Steam' | 'Epic Games' | 'GOG' | 'Xbox' | 'Modrinth'

export type Game = {
  id: string
  name: string
  store: Store
  installed: boolean
  /** When it was last played, as a key of the copy's days; empty for a game not played lately. */
  last: '' | keyof Copy['ui']['days']
  /** The colours Rustart picks from the art for its own interface: the darkest band, and the one its glass is tinted with. */
  deep: string
  c2: string
  /** The first screen's light: a deep base, then three vivid colours of the art, dark enough for white text. */
  mesh: [string, string, string, string]
}

// The first seven, played lately, fill the Continue shelf: one store after the other, so the mix shows at once.
export const games: Game[] = [
  { id: 'elden-ring', name: 'ELDEN RING', store: 'Steam', installed: true, last: 'today', deep: '#061918', c2: '#0d2d2e', mesh: ['#06120f', '#7a4c08', '#0f3a37', '#3d2b0b'] },
  { id: 'fortnite', name: 'Fortnite', store: 'Epic Games', installed: true, last: 'today', deep: '#3b026c', c2: '#8816ca', mesh: ['#170d1b', '#782f8e', '#491a81', '#77463e'] },
  { id: 'cyberpunk-2077', name: 'Cyberpunk 2077', store: 'GOG', installed: true, last: 'yesterday', deep: '#241b10', c2: '#595501', mesh: ['#110811', '#824500', '#5a3b2d', '#3b243a'] },
  { id: 'forza-horizon-5', name: 'Forza Horizon 5', store: 'Xbox', installed: true, last: 'yesterday', deep: '#2d1810', c2: '#654c3b', mesh: ['#1c1504', '#9b1d26', '#724b2c', '#165a85'] },
  { id: 'fabulously-optimized', name: 'Fabulously Optimized', store: 'Modrinth', installed: true, last: 'sunday', deep: '#191934', c2: '#21273c', mesh: ['#121130', '#016900', '#292a4b', '#1e5d78'] },
  { id: 'baldurs-gate-3', name: 'Baldur’s Gate 3', store: 'Steam', installed: true, last: 'dec10', deep: '#111d2d', c2: '#23405d', mesh: ['#121524', '#005c8f', '#1b3b5c', '#664248'] },
  { id: 'alan-wake-2', name: 'Alan Wake 2', store: 'Epic Games', installed: true, last: 'dec3', deep: '#1e131b', c2: '#39141d', mesh: ['#16151b', '#6c071e', '#90232d', '#42232c'] },
  { id: 'counter-strike-2', name: 'Counter-Strike 2', store: 'Steam', installed: true, last: '', deep: '#2d1906', c2: '#814907', mesh: ['#0a090b', '#903500', '#342742', '#685037'] },
  { id: 'the-witcher-3', name: 'The Witcher 3: Wild Hunt', store: 'GOG', installed: true, last: '', deep: '#231a1b', c2: '#485253', mesh: ['#1f1118', '#335f57', '#402332', '#6b474c'] },
  { id: 'halo-infinite', name: 'Halo Infinite', store: 'Xbox', installed: true, last: '', deep: '#181d1b', c2: '#4a4a4d', mesh: ['#0e1911', '#7a4713', '#475572', '#0f3a31'] },
  { id: 'rocket-league', name: 'Rocket League', store: 'Epic Games', installed: true, last: '', deep: '#3a1318', c2: '#5b4c57', mesh: ['#150f13', '#9b1e1f', '#425578', '#45252d'] },
  { id: 'hades-ii', name: 'Hades II', store: 'Steam', installed: true, last: '', deep: '#04080d', c2: '#091417', mesh: ['#040a10', '#1b4843', '#256159', '#0e3242'] },
  { id: 'disco-elysium', name: 'Disco Elysium', store: 'GOG', installed: true, last: '', deep: '#251a15', c2: '#714a2e', mesh: ['#1d140a', '#744a28', '#4e331f', '#68512a'] },
  { id: 'clair-obscur', name: 'Clair Obscur: Expedition 33', store: 'Steam', installed: true, last: '', deep: '#141413', c2: '#3f3e37', mesh: ['#171511', '#6a4f39', '#3f2811', '#62533a'] },
  { id: 'starfield', name: 'Starfield', store: 'Xbox', installed: false, last: '', deep: '#111923', c2: '#353d4a', mesh: ['#0c131e', '#304d62', '#253851', '#685036'] },
]

export const art = (game: Game, kind: 'hero' | 'card') => `/art/${game.id}-${kind}.webp`
/** Each card's own proportions, as stored: the stores' covers are 2:3, Epic's 3:4. */
export const cardHeight = (game: Game) => (game.id === 'alan-wake-2' || game.id === 'fortnite' ? 600 : 675)
