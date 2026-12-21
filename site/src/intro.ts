// The opening, once per visit. The logo's panes come together in the middle (index.html, before any script),
// then the mark flies to its place in the header (FLIP: its last box is measured, and it is played from the first one),
// while the front pane it leaves behind opens like a window onto the page, as the app opens onto the launcher.

const ASSEMBLED = 560 // ms: panes and play triangle in place (index.html's delays and durations)
const FLIGHT = 480 // ms: to the header, and the window opening with it
const PANE_RADIUS = 108 / 476 // corner radius over width, from the logo's construction (docs/brand.md)
const EASE = 'cubic-bezier(.7, 0, .2, 1)' // the app's own opening (src/intro.ts)

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Plays the opening over the page being drawn (`drawn`). `onOpen` runs as the page starts to show; the promise
 * resolves once it is uncovered. A key or a click ends it at once.
 */
export function reveal(drawn: Promise<void>, onOpen: () => void) {
  const html = document.documentElement
  const veil = document.getElementById('intro')!
  const logo = document.getElementById('intro-logo')!
  const root = document.getElementById('root')!
  try {
    sessionStorage.setItem('rustart-intro', '1')
  } catch {
    // Private windows may refuse storage: the opening then plays on each page, nothing breaks.
  }

  const listening = new AbortController()
  let skipped = false
  const skip = new Promise<void>((resolve) => {
    addEventListener('keydown', () => resolve(), { signal: listening.signal })
    addEventListener('pointerdown', () => resolve(), { signal: listening.signal })
  })
  skip.then(() => (skipped = true))

  let uncovered = () => {}
  const over = new Promise<void>((resolve) => (uncovered = resolve))
  const done = () => {
    if (!logo.isConnected) return
    listening.abort()
    // The name may still be sliding out as the mark lands: it ends on its own, unless the visitor skipped.
    const name = skipped && document.querySelector('[data-name]')
    for (const el of [root, logo, document.getElementById('top'), name]) if (el) el.getAnimations().forEach((animation) => animation.finish())
    root.style.clipPath = 'none'
    veil.remove()
    logo.remove()
    html.dataset.intro = 'seen'
    onOpen()
    uncovered()
    // The glass reads the page: let it look again now the page is uncovered.
    dispatchEvent(new Event('resize'))
  }
  // Skipped, it still waits for the page to be there: an empty window would be worse than the logo.
  skip.then(() => drawn).then(done)

  const play = async () => {
    if (reduced()) {
      // No travel: the logo stays still and the cover fades.
      await drawn
      root.style.clipPath = 'none'
      await Promise.race([Promise.all([veil, logo].map((el) => el.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished)), skip])
      return done()
    }

    // The type and the first picture are usually in by the time the panes are, and never waited on for long.
    await Promise.race([Promise.all([drawn, wait(ASSEMBLED - performance.now())]), skip])
    const hero = document.querySelector<HTMLImageElement>('img[data-first-art]')
    if (!skipped) await Promise.race([Promise.all([document.fonts.ready, hero?.decode().catch(() => {})]), wait(300), skip])
    if (skipped) return

    const mark = document.querySelector('[data-mark]')!.getBoundingClientRect()
    const from = logo.getBoundingClientRect()
    const pane = logo.querySelector('.front path')!.getBoundingClientRect()
    const dx = mark.left + mark.width / 2 - (from.left + from.width / 2)
    const dy = mark.top + mark.height / 2 - (from.top + from.height / 2)
    // The page is taller than the screen: the window is cut in its box, from the pane to the visible part of it.
    const page = root.getBoundingClientRect()
    const cut = (top: number, right: number, bottom: number, left: number, round: number) =>
      `inset(${top - page.top}px ${page.right - right}px ${page.bottom - bottom}px ${left - page.left}px round ${round}px)`

    root.style.clipPath = 'none'
    onOpen()
    root.animate([{ clipPath: cut(pane.top, pane.right, pane.bottom, pane.left, pane.width * PANE_RADIUS) }, { clipPath: cut(0, page.right, innerHeight, page.left, 0) }], { duration: FLIGHT, easing: EASE })
    // Seen through the opening window, the first screen settles back from a little closer, as a camera would.
    const first = document.getElementById('top')
    if (first) {
      const box = first.getBoundingClientRect()
      first.style.transformOrigin = `${pane.left + pane.width / 2 - box.left}px ${pane.top + pane.height / 2 - box.top}px`
      first.animate([{ scale: 1.06 }, { scale: 1 }], { duration: FLIGHT, easing: EASE })
    }
    logo.animate([{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${mark.width / from.width})` }], { duration: FLIGHT, easing: EASE, fill: 'forwards' })
    // The name slides out from behind the mark as it lands.
    document.querySelector('[data-name]')?.animate([{ clipPath: 'inset(0 100% 0 0)', translate: '-16px 0' }, { clipPath: 'inset(0 0 0 0)', translate: '0 0' }], { duration: 300, delay: FLIGHT - 160, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' })
    await Promise.race([wait(FLIGHT), skip])
    if (!skipped) done()
  }
  play()
  return over
}
