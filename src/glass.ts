import type { Palette } from '@/backend'
import { mix } from '@/color'

// Without the liquid glass, the library draws its own plain frosted panels: the look it falls back to without
// WebGL2. Refusing it the WebGL2 context before the first glass is drawn is enough, and frees the memory its
// shaders and page captures would use.
export function withoutGlass() {
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
    return type === 'webgl2' ? null : getContext.call(this, type, options)
  } as typeof getContext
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
export function refreshGlass() {
  clearTimeout(waiting)
  waiting = window.setTimeout(() => dispatchEvent(new Event('resize')), 150)
}
