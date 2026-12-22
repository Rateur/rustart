import { useRef, useState } from 'react'

import { loadColors, loadGames, loadMeta, setFavorite, setHidden, type Game } from '@/backend'
import { t } from '@/i18n'
import { notify } from '@/notify'

/** Most recently played first, then by name in the interface's language. */
export const newest = (a: Game, b: Game) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name, t.locale)

/** The games the screens share, the one shown, and what changes them. `library`: the games read at start. */
export function useLibrary(library: Game[]) {
  const [games, setGames] = useState(library)
  // The hidden games, while they're open with the password.
  const [unlocked, setUnlocked] = useState<Game[] | null>(null)
  const [selected, setSelected] = useState(library[0]?.id)
  // None on a PC with no game installed yet. A game that is gone (uninstalled, or locked again) gives way to the first.
  const game = [...games, ...(unlocked ?? [])].find((one) => one.id === selected) ?? games[0]

  /** The one way a game changes: in the library and among the hidden ones alike. */
  const patch = (change: (one: Game) => Game) => {
    setGames((now) => now.map(change))
    setUnlocked((now) => now && now.map(change))
  }
  const select = (picked: Game) => setSelected(picked.id)

  const hide = async (picked: Game) => {
    await setHidden(picked, true)
    const rest = games.filter((one) => one.id !== picked.id)
    setGames(rest)
    setUnlocked((now) => now && [...now, picked].sort(newest))
    setSelected(rest[0]?.id)
    notify('success', t.hidden(picked.name))
  }
  const show = async (picked: Game) => {
    await setHidden(picked, false)
    setUnlocked((now) => now && now.filter((one) => one.id !== picked.id))
    setGames((now) => [...now, picked].sort(newest))
    notify('success', t.shown(picked.name))
  }
  const favorite = async (picked: Game, value: boolean) => {
    await setFavorite(picked, value)
    patch((one) => (one.id === picked.id ? { ...one, favorite: value } : one))
  }
  // What would have kept the library waiting comes after it shows: the colours of art still to download, and genres from
  // the stores' catalogues. The next read has both on disk. One at a time: each holds one of Rust's few workers while it
  // downloads, and every return to the window asks again.
  const adding = useRef(false)
  const addRest = async () => {
    if (adding.current) return
    adding.current = true
    const add = (found: Record<string, Partial<Game>>) => patch((one) => ({ ...one, ...found[one.id] }))
    await Promise.allSettled([loadColors().then(add), loadMeta().then(add)])
    adding.current = false
  }
  // A game installed while Rustart was in the background shows up when it comes back to the front. One read at a
  // time: the window can get the focus twice in a row.
  const reading = useRef(false)
  const refresh = async () => {
    if (reading.current) return
    reading.current = true
    try {
      setGames(await loadGames())
      addRest()
    } finally {
      reading.current = false
    }
  }

  return { games, unlocked, setUnlocked, game, select, hide, show, favorite, addRest, refresh }
}
