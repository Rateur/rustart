// The home page: what Rustart is, shown working, then each thing it promises with its proof, and the ways to get it.

import { useEffect, useState } from 'react'

import { Ambient } from '@/components/Ambient'

import { Footer, Header, type Where } from './frame'
import { games } from './games'
import { GlassOn, useGlassOn } from './glass'
import { Get } from './home/Get'
import { Hero } from './home/Hero'
import { Open } from './home/Open'
import { Playing } from './home/Playing'
import { Privacy } from './home/Privacy'
import { Rest } from './home/Rest'
import { Stores } from './home/Stores'

/** The section in view, for the header to mark, and whether the page has moved from its top. */
function useWhere() {
  const [current, setCurrent] = useState<Where['current']>()
  const [lifted, setLifted] = useState(false)
  useEffect(() => {
    const lift = () => setLifted(scrollY > 8)
    lift()
    addEventListener('scroll', lift, { passive: true })
    // A section counts as in view once it crosses the band just under the header.
    const watch = new IntersectionObserver(
      (seen) => {
        for (const entry of seen) if (entry.isIntersecting) setCurrent(entry.target.id as Where['current'])
        if (scrollY < innerHeight / 2) setCurrent(undefined)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    for (const id of ['stores', 'playing', 'open', 'download']) watch.observe(document.getElementById(id)!)
    return () => {
      removeEventListener('scroll', lift)
      watch.disconnect()
    }
  }, [])
  return { current, lifted }
}

export function Home({ alternate }: { alternate: string }) {
  // The game picked in the preview: the first screen takes its light, as the launcher takes its colours.
  const [game, setGame] = useState(games[0])
  const glass = useGlassOn()
  const { current, lifted } = useWhere()
  return (
    <>
      <GlassOn value={glass}>
        <Header where={{ current, alternate }} lifted={lifted} />
      </GlassOn>
      {/* On a phone only the header takes the glass, for its menu: in the page, every tap on a game would wait for it. */}
      <GlassOn value={glass && matchMedia('(pointer: fine)').matches}>
        <main id="main">
          {/* Its light runs up under the header. */}
          <div className="relative isolate -mt-(--header) pt-(--header)">
            <Ambient mesh={game.mesh} className="-z-10 [mask-image:linear-gradient(#000_70%,transparent)]" />
            <Hero game={game} onGame={setGame} />
          </div>
          <Stores />
          <Playing />
          <Rest />
          <Privacy />
          <Open />
          <Get />
        </main>
        <Footer big />
      </GlassOn>
    </>
  )
}
