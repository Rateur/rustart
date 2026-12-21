import { useEffect, useState, type CSSProperties } from 'react'

import { reducedMotion } from '../motion'

/** The art's dark base, then three of its vivid colours (Rust: `art::Palette::mesh`). */
export type Mesh = [string, string, string, string]

const COLOURS = ['--mesh-base', '--mesh-a', '--mesh-b', '--mesh-c']

// The four colours are registered as colours: the browser then fades one game's into the next by itself. Outside a
// browser (the website renders its pages at build time) there is nothing to register.
if (typeof CSS !== 'undefined')
  for (const name of COLOURS) {
    try {
      CSS.registerProperty({ name, syntax: '<color>', inherits: false, initialValue: '#0b0b0f' })
    } catch {
      // Already registered: the module ran again (a hot reload during development).
    }
  }

// A fine grain over the glows, so their long gradients never show bands; drawn once, then tiled.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='.08'/%3E%3C/svg%3E")`

// Glows mixed in OKLCH, so the hues stay clean between them instead of turning to mud.
const LIGHT = [
  GRAIN,
  'radial-gradient(in oklch 70% 90% at 12% 8%, var(--mesh-a), transparent 72%)',
  'radial-gradient(in oklch 60% 80% at 92% 18%, var(--mesh-b), transparent 70%)',
  'radial-gradient(in oklch 80% 70% at 60% 100%, var(--mesh-c), transparent 75%)',
  'var(--mesh-base)',
].join(', ')

// `--ease-glide` is the app's theme token; the fallback is for the website, which draws this without the app's theme.

/** The light behind a screen, from the game shown. Plain CSS: nothing runs while it is still, nothing for the GPU to
 * draw again, and the app and the website's preview of it show the same one. */
export function Ambient({ mesh: [base, a, b, c], className = '' }: { mesh: Mesh; className?: string }) {
  // Read once shown, so a page rendered at build time and the live one start the same.
  const [still, setStill] = useState(false)
  useEffect(() => setStill(reducedMotion()), [])
  const style = {
    '--mesh-base': base,
    '--mesh-a': a,
    '--mesh-b': b,
    '--mesh-c': c,
    background: LIGHT,
    transition: still ? 'none' : COLOURS.map((name) => `${name} .8s var(--ease-glide, cubic-bezier(.2,.8,.2,1))`).join(', '),
  } as CSSProperties
  return <div aria-hidden className={`absolute inset-0 ${className}`} style={style} />
}
