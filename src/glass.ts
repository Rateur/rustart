import { flushSync } from 'react-dom'

import type { Palette } from '@/backend'
import { mix } from '@/color'
import { wait } from '@/motion'
import { controls } from '@/navigation'

// Without the liquid glass, the library draws its own plain frosted panels: the look it falls back to without
// WebGL2. Refusing it the WebGL2 context before the first glass is drawn is enough, and frees the memory its
// shaders and page captures would use.
export function withoutGlass() {
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
    return type === 'webgl2' ? null : getContext.call(this, type, options)
  } as typeof getContext
}

// The first time on a PC, the glass's shaders compile for seconds (warm.ts). The launcher doesn't wait for them: it shows
// with the plain panels, and what holds glass is drawn once more when they are ready (components/LateGlass.tsx).
let ready = true
const READY = 'glass-ready'
/** Whether the glass may be drawn yet: until then the library gets no engine (glass-engine.ts). */
export const glassReady = () => ready
export function onGlassReady(tell: () => void) {
  addEventListener(READY, tell)
  return () => removeEventListener(READY, tell)
}
/** What drawing the controls again would cut short: the opening, an open panel or list, a launch, a press. */
const BUSY = '#intro, [role=dialog], [role=combobox][aria-expanded=true], [aria-busy=true], :active'
/** Lets the glass in once `warm` is over. The focus stays where it is. */
export async function glassLater(warm: Promise<void>) {
  ready = false
  await warm
  while (document.querySelector(BUSY)) await wait(100)
  const at = controls().indexOf(document.activeElement as HTMLElement)
  ready = true
  flushSync(() => dispatchEvent(new Event(READY)))
  controls()[at]?.focus()
}

// The glass draws what lies under it from a picture of the page. It takes a new one when <html> changes or the window
// resizes, and each one costs a frame or more: the page asks for one only after it changed under the glass.

/** The glass takes the game's colours through `--glass-tint`, on <html> so every glass reads it at once. A plain
 * colour, not a color-mix(): the glass keeps plain colours, and would work a color-mix() out again on every frame.
 * Returns whether it changed: then the glass takes a new picture on its own. */
export function setTint(colors: Palette) {
  const tint = mix(colors.c2, colors.deep, 0.75)
  const root = document.documentElement.style
  if (root.getPropertyValue('--glass-tint') === tint) return false
  root.setProperty('--glass-tint', tint)
  return true
}

let waiting = 0
/** Asks the glass for a new picture of the page once it settles: a burst of changes (typing a search) costs one. */
export function refreshGlass(settle = 150) {
  clearTimeout(waiting)
  waiting = window.setTimeout(() => dispatchEvent(new Event('resize')), settle)
}

/** For a panel that opens: the press lights it, and with no pointer over it the light would stay. The glass looks again
 * once the panel has settled. */
export const refreshPanel = () => refreshGlass(800)
