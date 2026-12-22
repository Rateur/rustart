// The page is drawn first with each glass control in plain CSS, close to the look the glass has before its first
// frame, and working the same. The real glass (real.ts) replaces them once its code is loaded and its shaders are
// compiled in the background (warm.ts): mounting it earlier would compile them on the spot and stop the page for
// seconds. A browser that can't compile them in the background (Firefox) keeps the plain controls.

import { Children, cloneElement, createContext, useContext, useEffect, useState, type ReactElement, type ReactNode } from 'react'

import type { GlassActionButtonProps } from '@/components/liquid-glass/glass-action-button'
import type { GlassButtonProps } from '@/components/liquid-glass/glass-button'
import type { GlassCardProps } from '@/components/liquid-glass/glass-card'
import type { GlassTabsProps } from '@/components/liquid-glass/glass-tabs'

let real: typeof import('./real') | undefined
let release = () => {}
/** Resolves once the real glass may mount. */
export const glassReady = new Promise<void>((resolve) => (release = resolve))
/** Loads the real glass once its shaders are ready (`warm`), and lets it mount. */
export async function loadGlass(warm: Promise<boolean>) {
  if (!(await warm)) return
  real = await import('./real')
  release()
}

export const GlassOn = createContext(false)
/** Whether the real glass may mount yet: false on the first render, as the page was drawn, then true once it is ready. */
export function useGlassOn() {
  const [on, setOn] = useState(false)
  useEffect(() => void glassReady.then(() => setOn(true)), [])
  return on
}
/** The real glass's parts once they are on (GlassOn), for what the page builds from them itself. */
export const useRealGlass = () => (useContext(GlassOn) ? real : undefined)

const base = 'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none transition-[scale,background-color] duration-150 active:scale-[.97]'
const sizes = { sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5', md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4', lg: 'h-12 gap-2 px-6 text-small [&_svg]:size-[18px]', xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5' }
// Tinted glass takes the colour of the classes it is given; clear glass is a frosted white.
const looks = { tinted: '', clear: 'border border-white/15 bg-white/10 text-white backdrop-blur-md hover:bg-white/15' }

export function GlassButton({ asChild, children, icon, iconPosition = 'end', material = 'clear', size = 'md', className = '', ...rest }: GlassButtonProps) {
  const glass = useRealGlass()
  if (glass) return <glass.GlassButton {...{ asChild, icon, iconPosition, material, size, className, ...rest }}>{children}</glass.GlassButton>
  const classes = `${base} ${sizes[size]} ${looks[material]} ${className}`
  const content = (label: ReactNode) => (
    <>
      {iconPosition === 'start' && icon}
      {label}
      {iconPosition === 'end' && icon}
    </>
  )
  // A link drawn as a button: the page's own actions (download, star, the docs) are links.
  if (asChild) {
    const child = Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>
    return cloneElement(child, { className: `${classes} ${child.props.className ?? ''}` }, content(child.props.children))
  }
  // The page's handlers read nothing from the event.
  const { onClick, disabled } = rest as { onClick?: () => void; disabled?: boolean }
  return (
    <button type="button" className={`${classes} disabled:opacity-40`} onClick={onClick} disabled={disabled}>
      {content(children)}
    </button>
  )
}

/** As the glass's: pressed, it says it is working, then its success, and stays there; a failure lets it be pressed again. */
export function GlassActionButton(props: GlassActionButtonProps) {
  const glass = useRealGlass()
  const [state, setState] = useState<'idle' | 'pending' | 'success'>('idle')
  if (glass) return <glass.GlassActionButton {...props} />
  const run = async () => {
    setState('pending')
    try {
      await props.onAction()
      setState('success')
    } catch (error) {
      setState('idle')
      props.onActionError?.(error)
    }
  }
  const label = { idle: props.children, pending: props.pendingLabel ?? props.children, success: props.successLabel ?? props.children }[state]
  return (
    <button type="button" disabled={state !== 'idle'} onClick={run} className={`${base} ${sizes[props.size ?? 'md']} ${looks[props.material ?? 'clear']} ${props.className ?? ''}`}>
      {label}
      {props.icon}
    </button>
  )
}

export function GlassCard({ className = '', children, ...rest }: GlassCardProps) {
  const glass = useRealGlass()
  if (glass) return <glass.GlassCard className={className} {...rest}>{children}</glass.GlassCard>
  return <div className={`rounded-[28px] border border-white/45 bg-[#282828]/60 text-white backdrop-blur-[3px] backdrop-saturate-150 ${className}`}>{children}</div>
}

/** The launcher's tabs (src/components/Tabs.tsx). */
export function Tabs(props: GlassTabsProps<string>) {
  const glass = useRealGlass()
  if (glass) return <glass.Tabs {...props} />
  return (
    <div role="group" aria-label={props['aria-label']} className="inline-flex gap-1 rounded-full border border-white/15 bg-[#282828]/50 p-1 backdrop-blur-[8px]">
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === props.value}
          onClick={() => props.onValueChange(option.value)}
          className={`h-10 cursor-pointer rounded-full px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-white/10 ${option.value === props.value ? 'bg-white/25 hover:bg-white/25' : ''}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked = false }: { checked?: boolean }) {
  const glass = useRealGlass()
  if (glass) return <glass.Switch label="" color="#34c759" checked={checked} />
  return <span className="inline-block h-7 w-16 rounded-full" style={{ background: checked ? '#34c759' : 'rgb(255 255 255 / .25)' }} />
}
