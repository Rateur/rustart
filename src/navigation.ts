import { useEffect, useRef, useState } from 'react'

export type Direction = 'left' | 'right' | 'up' | 'down'

type Rect = { left: number; top: number; width: number; height: number }

/** The nearest element in a direction. Horizontally it stays on the row; vertically it takes the next row, even offset. */
export function nearest(from: Rect, to: Rect[], direction: Direction) {
  const center = (r: Rect) => [r.left + r.width / 2, r.top + r.height / 2]
  const [x, y] = center(from)
  let best = -1
  let score = Infinity
  to.forEach((rect, i) => {
    const [cx, cy] = center(rect)
    const ahead = { left: x - cx, right: cx - x, up: y - cy, down: cy - y }[direction]
    const cost = direction === 'left' || direction === 'right' ? ahead + Math.abs(cy - y) * 3 : ahead * 2 + Math.abs(cx - x)
    if (ahead > 4 && cost < score) [best, score] = [i, cost]
  })
  return best
}

/** The dialog in front, if any: the last one opened. */
const front = () => [...document.querySelectorAll('[role=dialog]')].at(-1)

/** What the focus can move to: in the dialog in front, else on the page. */
export const controls = () =>
  [...(front() ?? document).querySelectorAll<HTMLElement>('button, input:not([type=radio]), [role=radio]')].filter(
    (el) => !el.matches(':disabled, [tabindex="-1"]:not([role=radio])') && el.checkVisibility({ visibilityProperty: true }),
  )

/** The part of the page a control is in: a section, the screen, or the bar that floats at its top or its bottom. */
const part = (el: HTMLElement) => el.closest('section') ?? el.closest('main') ?? (el.getBoundingClientRect().top < innerHeight / 2 ? 'top' : 'bottom')

/** Where a control shows. Seen from outside, a row scrolled out of its list is on the list's edge, not under what follows. */
function place(el: HTMLElement, active: HTMLElement): Rect {
  const { left, top, width, height } = el.getBoundingClientRect()
  const list = el.closest('ul')
  return { left, top: list && !list.contains(active) ? Math.min(top, list.getBoundingClientRect().bottom) : top, width, height }
}

export function move(direction: Direction) {
  const all = controls()
  const active = document.activeElement as HTMLElement | null
  // Nothing has the focus (the opening, a panel that closed): it starts on the screen's first control.
  if (!active || active === document.body) return (all.find((el) => el.matches('[data-first]')) ?? all.find((el) => el.closest('main')) ?? all[0])?.focus()
  const others = all.filter((el) => el !== active)
  const pick = (from: HTMLElement[]) => from[nearest(active.getBoundingClientRect(), from.map((el) => place(el, active)), direction)]
  // The same part first: otherwise a floating bar would come before the covers under it. Sideways, never out of it.
  const here = part(active)
  let next = pick(others.filter((el) => part(el) === here))
  if (!next && (direction === 'up' || direction === 'down')) {
    next = pick(others)
    // Into the home screen's buttons or its shelf: onto Play or the game shown, not whatever is nearest.
    next = next?.closest('section')?.querySelector<HTMLElement>('[data-play], [data-first]') ?? next
  }
  if (!next) {
    // Nothing more to focus that way: the page scrolls instead, so what has no button (a changelog) can still be read.
    const main = active.closest('main')
    return main?.scrollBy({ top: { up: -0.6, down: 0.6, left: 0, right: 0 }[direction] * main.clientHeight, behavior: 'smooth' })
  }
  next.focus()
  next.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
}

const ARROWS: Record<string, Direction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }

/** What a controller can ask for: a direction, or what one of its buttons does. */
type PadAction = Direction | 'ok' | 'back' | 'previous' | 'next' | 'menu'

/** The standard layout's buttons (DualShock 4, DualSense, Xbox) and what they do. In this order they win when several
 * are held; the stick counts as the pad's arrows. */
const BUTTONS: [index: number, action: PadAction][] = [
  [14, 'left'], [15, 'right'], [12, 'up'], [13, 'down'], // the pad's arrows
  [0, 'ok'], // A, Cross
  [1, 'back'], // B, Circle
  [4, 'previous'], [5, 'next'], // L1, R1
  [9, 'menu'], // Menu, Options
]
/** How far the stick leans, from 0 to 1, before it counts as a press. */
const STICK = 0.6
/** Held, a direction repeats: first after this long, then every REPEAT ms. */
const FIRST_REPEAT = 380 // ms
const REPEAT = 120 // ms
/** How often the controller is read. Not once a frame: asking for frames makes the browser draw them all. */
const POLL = 16 // ms

/** What the user last touched. The two kinds of controller show their own buttons. */
export type Input = 'mouse' | 'keyboard' | 'xbox' | 'playstation'
export const isPad = (input?: string): input is 'xbox' | 'playstation' => input === 'xbox' || input === 'playstation'
/** Whether a controller is what the user last touched, now. */
export const onPad = () => isPad(document.documentElement.dataset.input)

/** What the controller is asking for now, or nothing. */
function read({ buttons, axes: [x = 0, y = 0] }: Gamepad): PadAction | '' {
  const leaning: Partial<Record<PadAction, boolean>> = { left: x < -STICK, right: x > STICK, up: y < -STICK, down: y > STICK }
  return BUTTONS.find(([index, action]) => buttons[index]?.pressed || leaning[action])?.[1] ?? ''
}

/** Arrow keys and controllers (standard layout: DualShock 4, DualSense, Xbox). Returns what the user last touched. */
export function useNavigation(actions: { onTab: (step: 1 | -1) => void; onBack: () => void; onMenu: () => void }) {
  const latest = useRef(actions)
  useEffect(() => { latest.current = actions })
  const [input, setInput] = useState<Input>('mouse')

  useEffect(() => {
    // The focus shows with a controller or the keyboard, and hides when the mouse moves (styles.css).
    const use = (next: Input) => {
      document.documentElement.dataset.input = next
      setInput(next)
    }
    use('mouse')
    const onMouse = (event: PointerEvent) => { if (event.movementX || event.movementY) use('mouse') }
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement
      // Escape goes back, as the controller's B does; an open dialog keeps it to close itself, a text field to clear itself.
      if (event.key === 'Escape' && !event.defaultPrevented && !front() && !el.matches('input')) return latest.current.onBack()
      const direction = ARROWS[event.key]
      const own = el.closest('[role=listbox], [role=combobox][aria-expanded=true]') || (el.matches('input, [role=radio]') && (direction === 'left' || direction === 'right'))
      if (!direction || event.defaultPrevented || own) return
      event.preventDefault()
      move(direction)
    }
    // Captured for up, down and Enter: the tab picker would take them for itself.
    const onCapture = (event: KeyboardEvent) => {
      // The controller's own key events (press, below) aren't the keyboard's.
      if (event.isTrusted) use('keyboard')
      const el = event.target as HTMLElement
      const direction = ARROWS[event.key]
      if (!el.matches('[role=radio], input[type=radio]') || !(direction === 'up' || direction === 'down' || event.key === 'Enter')) return
      event.preventDefault()
      event.stopPropagation()
      if (event.key === 'Enter') el.click()
      else move(direction)
    }
    addEventListener('pointermove', onMouse)
    addEventListener('keydown', onKey)
    addEventListener('keydown', onCapture, true)

    let timer = 0
    let held: PadAction | '' = ''
    let since = 0
    const press = (action: PadAction) => {
      const active = document.activeElement as HTMLElement | null
      const key = (name: string) => active?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
      // An open list is walked with its own keys.
      const list = active?.closest('[role=listbox], [role=combobox][aria-expanded=true]')
      const arrow = Object.keys(ARROWS).find((name) => ARROWS[name] === action)
      if (arrow) list ? key(arrow) : move(ARROWS[arrow])
      // With nothing to confirm yet, it only shows where the focus starts.
      else if (action === 'ok') list ? key('Enter') : active && active !== document.body ? active.click() : move('down')
      // An open panel keeps the controller until it is closed.
      else if (list || front()) (action === 'back' || action === 'menu') && key('Escape')
      else if (action === 'menu') latest.current.onMenu()
      else if (action === 'back') latest.current.onBack()
      else latest.current.onTab(action === 'next' ? 1 : -1)
    }
    const poll = () => {
      // Only the standard layout: on a wheel or a flight stick, the same numbers mean something else.
      const pads = navigator.getGamepads().filter((pad): pad is Gamepad => pad?.mapping === 'standard')
      // A game in front keeps the controller for itself: the reading stops until the window is back in front.
      if (!pads.length || !document.hasFocus()) return void (timer = 0)
      timer = window.setTimeout(poll, POLL)
      const pad = pads.find(read)
      const action = pad ? read(pad) : ''
      const now = performance.now()
      const again = action === held
      if (again && !(Object.values(ARROWS).includes(action as Direction) && now - since > FIRST_REPEAT)) return
      since = again ? now - (FIRST_REPEAT - REPEAT) : now
      held = action
      if (!pad || !action) return
      // Sony's vendor number, as Chromium writes it in the name: its buttons are symbols, not letters.
      use(pad.id.includes('054c') ? 'playstation' : 'xbox')
      press(action)
    }
    const start = () => { if (!timer) poll() }
    addEventListener('gamepadconnected', start)
    addEventListener('focus', start)
    start()
    return () => {
      removeEventListener('pointermove', onMouse)
      removeEventListener('keydown', onKey)
      removeEventListener('keydown', onCapture, true)
      removeEventListener('gamepadconnected', start)
      removeEventListener('focus', start)
      clearTimeout(timer)
    }
  }, [])

  return input
}
