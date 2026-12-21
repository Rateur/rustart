// The preview's library: invented games on original landscapes (public/art), with the colours the app would pick from them.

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
  { id: 'corvel-heights', name: 'Corvel Heights', store: 'Steam', installed: true, last: day.today, deep: '#0b1a38', c1: '#6f8fc0', c2: '#31538f', light: '#ffdc8c' },
  { id: 'saltglass', name: 'Saltglass', store: 'Steam', installed: true, last: day.today, deep: '#04252f', c1: '#3f9aa0', c2: '#12667a', light: '#ffe9a8' },
  { id: 'amber-ward', name: 'Amber Ward', store: 'Epic', installed: true, last: day.yesterday, deep: '#2b0e0d', c1: '#cf7d4a', c2: '#8a3d2a', light: '#ffe3a3' },
  { id: 'pale-meridian', name: 'Pale Meridian', store: 'GOG', installed: true, last: day.dec10, deep: '#211e16', c1: '#b3a98c', c2: '#6f6753', light: '#f5ebc8' },
  { id: 'veloce-coast', name: 'Veloce Coast', store: 'Xbox', installed: true, last: day.dec3, deep: '#08242f', c1: '#6fa6bd', c2: '#2c6a7c', light: '#ffd45e' },
  { id: 'tidewright', name: 'Tidewright', store: 'Steam', installed: true, last: day.nov26, deep: '#0c1b2e', c1: '#6f7f9c', c2: '#33506f', light: '#ffdfae' },
  { id: 'glasshaven', name: 'Glasshaven', store: 'Epic', installed: true, last: day.nov26, deep: '#0c1d30', c1: '#7ea3bf', c2: '#3c6184', light: '#d3f1ff' },
  { id: 'velvet-grid', name: 'Velvet Grid', store: 'GOG', installed: true, last: '', deep: '#1c0a2c', c1: '#a53a7c', c2: '#5a2468', light: '#ffe08f' },
  { id: 'cairnfield', name: 'Cairnfield', store: 'Steam', installed: true, last: '', deep: '#0f2423', c1: '#8aa8a8', c2: '#466a69', light: '#f0f5c6' },
  { id: 'marisol-bay', name: 'Marisol Bay', store: 'Epic', installed: true, last: '', deep: '#101a33', c1: '#8a6f93', c2: '#3c4c78', light: '#ffd08a' },
  { id: 'ashen-pines', name: 'Ashen Pines', store: 'Steam', installed: true, last: '', deep: '#240714', c1: '#b5344a', c2: '#6d1a35', light: '#ffc98a' },
  { id: 'lantern-wood', name: 'Lantern Wood', store: 'GOG', installed: true, last: '', deep: '#17133a', c1: '#8a7cc0', c2: '#4c4690', light: '#ffe58f' },
  { id: 'altitude-club', name: 'Altitude Club', store: 'Epic', installed: true, last: '', deep: '#150f3d', c1: '#7a86e6', c2: '#4a3fa8', light: '#ffe36b' },
  { id: 'mossrun-valley', name: 'Mossrun Valley', store: 'Modrinth', installed: true, last: '', deep: '#10301a', c1: '#8cc07a', c2: '#4c8f4a', light: '#f2e0a6' },
  { id: 'fernwick', name: 'Fernwick', store: 'Xbox', installed: true, last: '', deep: '#0c2a22', c1: '#6fae8a', c2: '#2f7a5c', light: '#ffe6a0' },
  { id: 'basalt-line', name: 'Basalt Line', store: 'Steam', installed: true, last: '', deep: '#17181a', c1: '#9b9383', c2: '#55544f', light: '#ffe07a' },
  { id: 'orchard-moon', name: 'Orchard Moon', store: 'Steam', installed: false, last: '', deep: '#11261d', c1: '#7f9f8a', c2: '#3f6f55', light: '#ffe2a0' },
]

export const art = (game: Game, kind: 'hero' | 'card') => `/art/${game.id}-${kind}.webp`
