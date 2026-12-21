import '@fontsource-variable/hubot-sans/standard.css'
import './styles.css'

import { startTransition, StrictMode, useEffect, type ReactNode } from 'react'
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
  // Where each part is comes from the observer's own first look, not from measuring the page, which would lay all of
  // it out at once. A part still below the screen hides, now that this script is here to show it again; a part in
  // view, or already passed, stays as it is.
  const watch = new IntersectionObserver(
    (seen) => {
      for (const { target, isIntersecting, boundingClientRect } of seen) {
        if (!isIntersecting && boundingClientRect.top >= innerHeight) target.classList.add('below')
        else {
          target.classList.remove('below')
          watch.unobserve(target)
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  )
  for (const part of document.querySelectorAll('[data-rise]')) watch.observe(part)
}

/** Tells the opening (index.html) the page is live once React has taken it over and drawn a frame since: it may open
 * onto it. */
function Live({ children }: { children: ReactNode }) {
  useEffect(() => void requestAnimationFrame(() => requestAnimationFrame(() => window.rustartLive?.())), [])
  return children
}

// Only the home page comes alive here; the docs have their own few lines (docs-live.ts), the rest is complete as drawn.
if (root.dataset.page === 'home') {
  const t = copies[html.lang === 'fr' ? 'fr' : 'en']
  // The page is already drawn under the opening: it is taken over during it, while the logo stands still, in short
  // steps (a transition), so a tap or a key never waits for the whole page.
  startTransition(() => {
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
  })
  ;(window.rustartIntro ?? Promise.resolve()).then(() => {
    entrances()
    // The glass comes last. Its shaders compile aside at once (warm.ts); its code is read and it mounts once the page
    // has been quiet for a while, so mounting it never stands between a visitor and their first clicks. Waiting for it
    // under the logo would hold a first visit for seconds; until then each control is drawn in plain CSS, close to
    // the glass's own look (glass.tsx).
    const warm = warmGlass()
    setTimeout(() => loadGlass(warm), 6000)
  })
}
