import { useEffect, useState } from 'react'

import { art, type Game } from '@/backend'
import { refreshGlass, setTint } from '@/glass'

/** The fullscreen art. A new one is decoded first, then fades in over the previous one, which stays under it during
 * the fade. At the end the page takes the game's colours and the glass a new picture, once. Art skipped past while
 * moving fast along the shelf never shows. */
export function Backdrop({ game }: { game: Game }) {
  const [shown, setShown] = useState([game])
  const last = shown[shown.length - 1]
  useEffect(() => {
    if (last.id === game.id) return
    let wanted = true
    const next = new Image()
    next.crossOrigin = 'anonymous'
    next.src = art(game, 'hero')
    // A hero that fails to decode still shows: the page falls back to the game's colours.
    void next
      .decode()
      .catch(() => {})
      .then(() => wanted && setShown((now) => [now[now.length - 1], game]))
    return () => {
      wanted = false
    }
  }, [game, last.id])
  // The colours of art still to download come after the art itself (useLibrary.ts).
  useEffect(() => {
    if (last.id === game.id) setTint(game)
  }, [game])
  return (
    <div aria-hidden className="absolute inset-0">
      {shown.map((one) => (
        <img
          key={one.id}
          src={art(one, 'hero')}
          alt=""
          crossOrigin="anonymous"
          className="hero absolute inset-0 size-full object-cover"
          onAnimationEnd={() => {
            // `game` over the copy kept here: its colours may have come since. A new tint makes the glass take a new
            // picture on its own; the same tint doesn't.
            if (!setTint(one.id === game.id ? game : one)) refreshGlass()
          }}
        />
      ))}
      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 30%, ${game.deep}00 68%)` }} />
    </div>
  )
}
