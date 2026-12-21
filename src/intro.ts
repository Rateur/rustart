// The opening: the logo's panes come together (index.html), then the front pane becomes a window onto the
// launcher and opens to the whole screen. It lasts as long as the loading, and never less than the logo needs.

import { reducedMotion } from './motion'

const ASSEMBLED = 650 // ms: the panes and the play triangle are in place (index.html's delays and durations)
const OPEN = 750 // ms: the window grows to the screen
const PANE_RADIUS = 108 / 476 // corner radius over width, from the logo's construction
const PATIENCE = 2500 // ms: the longest the logo waits for the launcher's art before it opens anyway

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Opens the launcher through the logo. Call once, after the first render. */
export async function reveal() {
  const intro = document.getElementById('intro')
  const root = document.getElementById('root')
  if (!intro || !root) return

  // A key or a click skips the wait for the logo, not the loading: the launcher is already there to show.
  const skip = new Promise((resolve) => {
    addEventListener('keydown', resolve, { once: true })
    addEventListener('pointerdown', resolve, { once: true })
  })
  const hero = document.querySelector<HTMLImageElement>('img.hero')
  await Promise.race([Promise.all([wait(ASSEMBLED - performance.now()), hero?.decode().catch(() => {})]), skip, wait(PATIENCE)])

  const done = () => {
    root.style.clipPath = 'none'
    root.getAnimations().forEach((animation) => animation.cancel())
    intro.remove()
    // The glass reads the page: let it look again now the launcher is uncovered.
    dispatchEvent(new Event('resize'))
  }
  if (reducedMotion()) {
    root.style.clipPath = 'none'
    await intro.animate({ opacity: [1, 0] }, { duration: 150, fill: 'forwards' }).finished
    return done()
  }

  const pane = intro.querySelector('.front')!.getBoundingClientRect()
  const opening = `inset(${pane.top}px ${innerWidth - pane.right}px ${innerHeight - pane.bottom}px ${pane.left}px round ${pane.width * PANE_RADIUS}px)`
  const ease = 'cubic-bezier(.7, 0, .2, 1)'
  for (const [name, shift] of [['.back', -64], ['.middle', -32], ['.play', 0]] as const) {
    intro.querySelector(name)?.animate({ translate: ['0 0', `${shift}px ${shift}px`], opacity: [1, 0] }, { duration: OPEN * 0.6, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' })
  }
  await root.animate(
    [
      { clipPath: opening, opacity: 0 },
      { clipPath: opening, opacity: 1, offset: 0.12 },
      { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 },
    ],
    { duration: OPEN, easing: ease, fill: 'forwards' },
  ).finished
  done()
}
