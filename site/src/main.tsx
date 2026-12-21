import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/mona-sans/standard.css'
import './styles.css'

import { StrictMode } from 'react'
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
  const parts = [...document.querySelectorAll('[data-rise]')]
  for (const part of parts) if (part.getBoundingClientRect().top < innerHeight) part.classList.add('in')
  // Hidden only now that this script is here to show them again.
  html.classList.add('motion')
  const watch = new IntersectionObserver(
    (seen) => {
      for (const entry of seen) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('in')
        watch.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  )
  for (const part of parts) if (!part.classList.contains('in')) watch.observe(part)
}

// Only the home page comes alive; the others are complete as drawn (pages.tsx).
if (root.dataset.page === 'home') {
  // The glass's code loads and its shaders compile in the background from the start, the opening's time included.
  loadGlass(warmGlass())
  const t = copies[html.lang === 'fr' ? 'fr' : 'en']
  // The page is already drawn: it is taken over once the opening is over, so the two never share a frame.
  ;(window.rustartIntro ?? Promise.resolve()).then(() => {
    hydrateRoot(
      root,
      <StrictMode>
        <CopyContext value={t}>
          <Home alternate={copies[t.other.lang].paths.home} />
        </CopyContext>
      </StrictMode>,
    )
    entrances()
  })
}
