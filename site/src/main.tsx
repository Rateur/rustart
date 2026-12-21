import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/mona-sans/standard.css'
import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { setGlassTempo } from '@/components/liquid-glass/engine'

import { App } from './App'
import { releaseGlass } from './glass'
import { reveal } from './intro'
import { warmGlass } from './warm'

setGlassTempo('quick')

const html = document.documentElement
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
// Hidden only now that this script is here to show them again.
if (!still) html.classList.add('motion')

let started = false
/** Each section's parts rise in order the first time it comes into view. */
function entrances() {
  if (still || started) return
  started = true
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
  document.querySelectorAll('[data-rise]').forEach((el) => watch.observe(el))
}

/** Draws the page; resolves once it is on screen. */
function draw() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  // Two frames, or a tenth of a second where frames are paused (a tab opened in the background).
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    setTimeout(resolve, 100)
  })
}

const warm = warmGlass()
// A second page of the visit opens at once.
const opened = html.dataset.intro === 'seen' ? draw().then(entrances) : reveal(draw(), entrances)
// The glass mounts once its shaders are ready and the opening is over (glass.tsx).
Promise.all([warm, opened]).then(releaseGlass)
