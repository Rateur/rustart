// The preview's library: games from the author's own library, as Rustart shows them, with the colours it picked from
// their art (public/art). Names and art belong to their publishers.

import { t } from './copy'

export type Game = {
  id: string
  name: string
  store: 'Steam' | 'Epic' | 'GOG' | 'Xbox' | 'Modrinth'
  installed: boolean
  last: string
  deep: string
  c1: string
  c2: string
  light: string
}

const day = t.ui.days

export const games: Game[] = [
  { id: 'clair-obscur', name: 'Clair Obscur: Expedition 33', store: 'Steam', installed: true, last: day.today, deep: '#171614', c1: '#6b6456', c2: '#424038', light: '#cfc2a0' },
  { id: 'fortnite', name: 'Fortnite', store: 'Epic', installed: true, last: day.today, deep: '#231833', c1: '#9cb9d7', c2: '#4d4f60', light: '#fcfffb' },
  { id: 'cyberpunk-2077', name: 'Cyberpunk 2077', store: 'GOG', installed: true, last: day.yesterday, deep: '#070a0a', c1: '#292529', c2: '#191517', light: '#857258' },
  { id: 'spider-man', name: 'Marvel’s Spider-Man Remastered', store: 'Steam', installed: true, last: day.yesterday, deep: '#2c0102', c1: '#7f0203', c2: '#520101', light: '#b0464b' },
  { id: 'gta-v', name: 'Grand Theft Auto V Enhanced', store: 'Epic', installed: true, last: day.dec10, deep: '#010102', c1: '#8e6953', c2: '#533228', light: '#dbddc8' },
  { id: 'minecraft', name: 'Minecraft for Windows', store: 'Xbox', installed: true, last: day.dec3, deep: '#1b1d12', c1: '#84a4d3', c2: '#435355', light: '#dee4fd' },
  { id: 'forza-horizon-6', name: 'Forza Horizon 6', store: 'Steam', installed: true, last: day.nov26, deep: '#28191a', c1: '#fafafa', c2: '#4e5051', light: '#fefefe' },
  { id: 'kid-a-mnesia', name: 'KID A MNESIA EXHIBITION', store: 'Epic', installed: true, last: '', deep: '#12100e', c1: '#87534c', c2: '#4c261e', light: '#fcfaf2' },
  { id: 'death-stranding', name: 'DEATH STRANDING', store: 'Steam', installed: true, last: '', deep: '#030708', c1: '#191e1e', c2: '#0f1314', light: '#605543' },
  { id: 'detroit', name: 'Detroit: Become Human', store: 'Steam', installed: true, last: '', deep: '#141c32', c1: '#b392aa', c2: '#4f4e68', light: '#eee9ee' },
  { id: 'cult-of-the-lamb', name: 'Cult of the Lamb', store: 'Steam', installed: true, last: '', deep: '#3e1314', c1: '#d1c3b5', c2: '#5e4d47', light: '#f6efdf' },
  { id: 'modrinth-classic', name: 'Classic', store: 'Modrinth', installed: true, last: '', deep: '#191835', c1: '#3b5e58', c2: '#23283e', light: '#81cd64' },
  { id: 'nier-automata', name: 'NieR:Automata™', store: 'Steam', installed: true, last: '', deep: '#171d23', c1: '#6e7e8c', c2: '#44525d', light: '#deeaee' },
  { id: 'dispatch', name: 'Dispatch', store: 'Steam', installed: true, last: '', deep: '#231a1e', c1: '#848672', c2: '#4c505a', light: '#c7caa3' },
  { id: 'castle-crashers', name: 'Castle Crashers', store: 'Steam', installed: true, last: '', deep: '#341331', c1: '#9c8b67', c2: '#704936', light: '#ecf18b' },
  { id: 'maneater', name: 'Maneater', store: 'Steam', installed: true, last: '', deep: '#131e23', c1: '#75b1bd', c2: '#35575e', light: '#b9dfdc' },
  { id: 'lego-the-hobbit', name: 'LEGO® The Hobbit™', store: 'Steam', installed: false, last: '', deep: '#121720', c1: '#67676c', c2: '#403847', light: '#e7cf9f' },
]

export const art = (game: Game, kind: 'hero' | 'card') => `/art/${game.id}-${kind}.webp`
