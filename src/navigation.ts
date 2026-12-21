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

export function move(direction: Direction) {
  const scope = document.querySelector('[role=dialog]') ?? document
  const all = [...scope.querySelectorAll<HTMLElement>('button, input:not([type=radio]), [role=radio]')].filter(
    (el) => !el.matches(':disabled, [tabindex="-1"]:not([role=radio])') && el.checkVisibility({ visibilityProperty: true }),
  )
  const active = document.activeElement as HTMLElement | null
  if (!active || active === document.body) return document.querySelector<HTMLElement>('[data-first]')?.focus()
  const others = all.filter((el) => el !== active)
  const pick = (from: HTMLElement[]) => from[nearest(active.getBoundingClientRect(), from.map((el) => el.getBoundingClientRect()), direction)]
  // The same area first: otherwise the floating bar would come before the covers below it.
  const zone = active.closest('main')
  const next = pick(others.filter((el) => el.closest('main') === zone)) ?? pick(others)
  // Nothing more to focus that way: the page scrolls instead, so what has no button (a changelog) can still be read.
  if (!next) return zone?.scrollBy({ top: { up: -0.6, down: 0.6, left: 0, right: 0 }[direction] * zone.clientHeight, behavior: 'smooth' })
  next.focus()
  next.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
}

const ARROWS: Record<string, Direction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }

/** What a controller can ask for: a direction, or one of the four things its buttons do. */
type PadAction = Direction | 'ok' | 'back' | 'tab' | 'menu'

/** The standard layout's buttons (DualShock 4, DualSense, Xbox) and what they do. In this order they win when several
 * are held; the stick counts as the pad's arrows. */
const BUTTONS: [index: number, action: PadAction][] = [
  [14, 'left'], [15, 'right'], [12, 'up'], [13, 'down'], // the pad's arrows
  [0, 'ok'], // A, Cross
  [1, 'back'], // B, Circle
  [4, 'tab'], [5, 'tab'], // L1, R1
  [9, 'menu'], // Menu, Options
]
/** How far the stick leans, from 0 to 1, before it counts as a press. */
const STICK = 0.6
/** Held, a direction repeats: first after this long, then every REPEAT ms. */
const FIRST_REPEAT = 380 // ms
const REPEAT = 120 // ms

/** What the controller is asking for now, or nothing. */
function read({ buttons, axes: [x = 0, y = 0] }: Gamepad): PadAction | '' {
  const leaning: Partial<Record<PadAction, boolean>> = { left: x < -STICK, right: x > STICK, up: y < -STICK, down: y > STICK }
  return BUTTONS.find(([index, action]) => buttons[index]?.pressed || leaning[action])?.[1] ?? ''
}

/** Arrow keys and controllers (standard layout: DualShock 4, DualSense, Xbox). */
export function useNavigation(actions: { onTab: () => void; onBack: () => void; onMenu: () => void }) {
  const latest = useRef(actions)
  useEffect(() => { latest.current = actions })
  const [pad, setPad] = useState(false)

  // With a controller the cursor hides and the focus always shows; the mouse takes over as soon as it moves.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-pad', pad)
    const onMouse = (event: PointerEvent) => { if (event.movementX || event.movementY) setPad(false) }
    addEventListener('pointermove', onMouse)
    return () => removeEventListener('pointermove', onMouse)
  }, [pad])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement
      // Escape goes back, as the controller's B does; an open dialog keeps it to close itself, a text field to clear itself.
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('[role=dialog]') && !el.matches('input')) return latest.current.onBack()
      const direction = ARROWS[event.key]
      const own = el.closest('[role=listbox], [role=combobox][aria-expanded=true]') || (el.matches('input, [role=radio]') && (direction === 'left' || direction === 'right'))
      if (!direction || event.defaultPrevented || own) return
      event.preventDefault()
      move(direction)
    }
    // Captured for up and down: the tab picker would take them for itself.
    const onCapture = (event: KeyboardEvent) => {
      const direction = ARROWS[event.key]
      if ((direction === 'up' || direction === 'down') && (event.target as HTMLElement).matches('[role=radio], input[type=radio]')) {
        event.preventDefault()
        event.stopPropagation()
        move(direction)
      }
    }
    addEventListener('keydown', onKey)
    addEventListener('keydown', onCapture, true)

    let frame = 0
    let held: PadAction | '' = ''
    let since = 0
    const press = (action: PadAction) => {
      const active = document.activeElement as HTMLElement | null
      const key = (name: string) => active?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }))
      // An open list is walked with its own keys.
      const list = active?.closest('[role=listbox], [role=combobox][aria-expanded=true]')
      const arrow = Object.keys(ARROWS).find((name) => ARROWS[name] === action)
      if (arrow) list ? key(arrow) : move(ARROWS[arrow])
      else if (action === 'ok') list ? key('Enter') : active?.click()
      else if (action === 'tab') latest.current.onTab()
      else if (action === 'menu') latest.current.onMenu()
      else if (action === 'back') list || document.querySelector('[role=dialog]') ? key('Escape') : latest.current.onBack()
    }
    const poll = (now: number) => {
      const gamepad = navigator.getGamepads().find(Boolean)
      if (!gamepad) return void (frame = 0)
      frame = requestAnimationFrame(poll)
      // A game in front keeps the controller for itself.
      if (!document.hasFocus()) return
      const action = read(gamepad)
      const again = action === held
      if (again && !(Object.values(ARROWS).includes(action as Direction) && now - since > FIRST_REPEAT)) return
      since = again ? now - (FIRST_REPEAT - REPEAT) : now
      held = action
      if (!action) return
      setPad(true)
      press(action)
    }
    const start = () => { if (!frame) frame = requestAnimationFrame(poll) }
    addEventListener('gamepadconnected', start)
    start()
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('keydown', onCapture, true)
      removeEventListener('gamepadconnected', start)
      cancelAnimationFrame(frame)
    }
  }, [])

  return pad
}
