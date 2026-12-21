import { useState } from 'react'

import { art, type Game } from '@/backend'

/** The fullscreen art. The previous one stays under it during the fade, and the glass reads the page again at the end (it captured it midway). */
export function Backdrop({ game }: { game: Game }) {
  const [shown, setShown] = useState([game])
  if (shown[shown.length - 1] !== game) setShown([shown[shown.length - 1], game])
  return (
    <div aria-hidden className="absolute inset-0">
      {shown.map((one) => (
        <img key={one.id} src={art(one, 'hero')} alt="" className="hero absolute inset-0 size-full object-cover" onAnimationEnd={() => dispatchEvent(new Event('resize'))} />
      ))}
      <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${game.deep} 4%, ${game.deep}cc 30%, ${game.deep}00 68%)` }} />
    </div>
  )
}
