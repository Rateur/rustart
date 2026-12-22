// The preview's library: well-known games from each store, with each store's own art (public/art, resized once to
// WebP) and the colours the app itself takes from that art (src-tauri/src/art.rs, `Palette`), so the preview shows
// the light the app would. Names and art belong to their publishers.

import type { Copy } from './copy'

export type Store = 'Steam' | 'Epic Games' | 'GOG' | 'Xbox' | 'Modrinth'

/** The five stores whose games Rustart reads, as the page names them, with their logo (logos.tsx; Xbox's is a name
 * only) and the store its games carry. */
export const STORES = [
  { key: 'steam', name: 'Steam', logo: 'Steam', store: 'Steam' },
  { key: 'epic', name: 'Epic Games', logo: 'Epic Games', store: 'Epic Games' },
  { key: 'gog', name: 'GOG Galaxy', logo: 'GOG', store: 'GOG' },
  { key: 'xbox', name: 'Xbox', logo: '', store: 'Xbox' },
  { key: 'modrinth', name: 'Modrinth', logo: 'Modrinth', store: 'Modrinth' },
] as const satisfies { key: string; name: string; logo: string; store: Store }[]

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
  /** The light behind a screen, as the app draws it (src/components/Ambient.tsx): a dark base, then three vivid
   * colours of the art, dark enough for white text. */
  mesh: [string, string, string, string]
}

// The first seven, played lately, fill the Continue shelf: one store after the other, so the mix shows at once.
export const games: Game[] = [
  { id: 'elden-ring', name: 'ELDEN RING', store: 'Steam', installed: true, last: 'today', deep: '#0c2020', c2: '#1d413e', mesh: ['#001210', '#25453f', '#855900', '#7f5c29'] },
  { id: 'fortnite', name: 'Fortnite', store: 'Epic Games', installed: true, last: 'today', deep: '#3a036b', c2: '#8a16cc', mesh: ['#120918', '#9300c4', '#6300b9', '#624648'] },
  { id: 'cyberpunk-2077', name: 'Cyberpunk 2077', store: 'GOG', installed: true, last: 'yesterday', deep: '#271916', c2: '#595504', mesh: ['#0e0811', '#6a6700', '#736300', '#69523a'] },
  { id: 'forza-horizon-5', name: 'Forza Horizon 5', store: 'Xbox', installed: true, last: 'yesterday', deep: '#311711', c2: '#624d3b', mesh: ['#110d03', '#b71826', '#584b2d', '#6c6348'] },
  { id: 'fabulously-optimized', name: 'Fabulously Optimized', store: 'Modrinth', installed: true, last: 'sunday', deep: '#191933', c2: '#22263c', mesh: ['#0a0a20', '#0b7900', '#236b90', '#467122'] },
  { id: 'baldurs-gate-3', name: 'Baldur’s Gate 3', store: 'Steam', installed: true, last: 'dec10', deep: '#121d2c', c2: '#294867', mesh: ['#040d1e', '#106a99', '#235077', '#006d90'] },
  { id: 'alan-wake-2', name: 'Alan Wake 2', store: 'Epic Games', installed: true, last: 'dec3', deep: '#1e151c', c2: '#3a161e', mesh: ['#120b0f', '#7a0a21', '#4e151f', '#58685d'] },
  { id: 'counter-strike-2', name: 'Counter-Strike 2', store: 'Steam', installed: true, last: '', deep: '#2e1904', c2: '#814906', mesh: ['#000000', '#925000', '#984b00', '#482917'] },
  { id: 'the-witcher-3', name: 'The Witcher 3: Wild Hunt', store: 'GOG', installed: true, last: '', deep: '#241a1b', c2: '#495252', mesh: ['#130a10', '#546864', '#536866', '#514245'] },
  { id: 'halo-infinite', name: 'Halo Infinite', store: 'Xbox', installed: true, last: '', deep: '#181d1b', c2: '#4a4d51', mesh: ['#07100b', '#845831', '#785d48', '#585c63'] },
  { id: 'rocket-league', name: 'Rocket League', store: 'Epic Games', installed: true, last: '', deep: '#220f13', c2: '#5d3a4a', mesh: ['#130a0d', '#8c2a25', '#546380', '#436a78'] },
  { id: 'hades-ii', name: 'Hades II', store: 'Steam', installed: true, last: '', deep: '#050a0f', c2: '#0a1619', mesh: ['#070e13', '#214440', '#366b66', '#192d2c'] },
  { id: 'disco-elysium', name: 'Disco Elysium', store: 'GOG', installed: true, last: '', deep: '#261a13', c2: '#704933', mesh: ['#150b04', '#7f5b33', '#7c5842', '#7d5a45'] },
  { id: 'clair-obscur', name: 'Clair Obscur: Expedition 33', store: 'Steam', installed: true, last: '', deep: '#1e1c17', c2: '#535047', mesh: ['#0e0d0a', '#6c624a', '#6b6250', '#6c6348'] },
  { id: 'starfield', name: 'Starfield', store: 'Xbox', installed: false, last: '', deep: '#121923', c2: '#363e4b', mesh: ['#070e17', '#93462a', '#364856', '#69644b'] },
]

export const art = (game: Game, kind: 'hero' | 'card') => `/art/${game.id}-${kind}.webp`
/** The hero art in its two widths: a phone takes the 800 px one. */
export const heroes = (game: Game) => ({ srcSet: `/art/${game.id}-hero-800.webp 800w, ${art(game, 'hero')} 1600w`, sizes: '(min-width: 1024px) min(94vw, 1600px), 100vw' })
/** The small covers, of the shelf and the stores' stacks, in their two widths: one for all of a phone's, the other for
 * all of a wider screen's, so no cover comes down twice. */
export const covers = (game: Game) => ({ srcSet: `/art/${game.id}-card-240.webp 240w, ${art(game, 'card')} 450w`, sizes: '(min-width: 640px) 450px, 64px' })
/** Each card's own proportions, as stored: the stores' covers are 2:3, Epic's 3:4. */
export const cardHeight = (game: Game) => (game.id === 'alan-wake-2' || game.id === 'fortnite' ? 600 : 675)
