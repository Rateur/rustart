import '@fontsource-variable/hubot-sans/standard.css'
import './styles.css'

import { StrictMode, useEffect, type ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'

import { copies, CopyContext } from './copy'
import { loadGlass } from './glass'
import { Home } from './Home'
import { warmGlass } from './warm'

const html = document.documentElement
const root = document.getElementById('root')!

/** Each section's parts rise in order the first time they come into view; those already in view stay as they are. */
function entrances() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // Hidden only now that this script is here to show them again, one by one: no restyle of the whole page.
  const parts = [...document.querySelectorAll('[data-rise]')].filter((part) => part.getBoundingClientRect().top >= innerHeight)
  for (const part of parts) part.classList.add('below')
  const watch = new IntersectionObserver(
    (seen) => {
      for (const entry of seen) {
        if (!entry.isIntersecting) continue
        entry.target.classList.remove('below')
        watch.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  )
  for (const part of parts) watch.observe(part)
}

/** Tells the opening (index.html) the page is live once React has taken it over and drawn a frame since (the light's
 * shader sizes its canvas then): it may open onto it. */
function Live({ children }: { children: ReactNode }) {
  useEffect(() => void requestAnimationFrame(() => requestAnimationFrame(() => window.rustartLive?.())), [])
  return children
}

// Only the home page comes alive; the others are complete as drawn (pages.tsx).
if (root.dataset.page === 'home') {
  const t = copies[html.lang === 'fr' ? 'fr' : 'en']
  // The page is already drawn under the opening: it is taken over during it, while the logo stands still.
  hydrateRoot(
    root,
    <StrictMode>
      <CopyContext value={t}>
        <Live>
          <Home alternate={copies[t.other.lang].paths.home} />
        </Live>
      </CopyContext>
    </StrictMode>,
  )
  ;(window.rustartIntro ?? Promise.resolve()).then(() => {
    entrances()
    // The glass comes last, when the page has nothing else to do: its code, its shaders compiled aside, then itself.
    // Waiting for it under the logo would hold a first visit for seconds while the shaders compile; until then each
    // control is drawn in plain CSS, close to the glass's own look (glass.tsx).
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200))
    idle(() => loadGlass(warmGlass()), { timeout: 2000 })
  })
}
