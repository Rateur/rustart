// The glass mounts once its shaders are compiled in the background (warm.ts) and the opening is over: mounting it
// earlier would compile them on the spot and stop the page for seconds on a cold cache. Until then each piece is the
// same control in plain CSS, close to the look the glass itself has before its first frame, and it works the same.

import { Children, cloneElement, createContext, useContext, useState, type ReactElement, type ReactNode } from 'react'

import { Tabs as GlassBar } from '@/components/Tabs'
import { Switch as GlassToggle } from '@/components/liquid-glass/controls/Switch'
import { GlassActionButton as GlassAction, type GlassActionButtonProps } from '@/components/liquid-glass/glass-action-button'
import { GlassButton as GlassPress, type GlassButtonProps } from '@/components/liquid-glass/glass-button'
import { GlassCard as GlassPane, type GlassCardProps } from '@/components/liquid-glass/glass-card'
import type { GlassTabsProps } from '@/components/liquid-glass/glass-tabs'

let release = () => {}
/** Resolves when the glass may mount: main.tsx releases it. */
export const glassReady = new Promise<void>((resolve) => (release = resolve))
export const releaseGlass = () => release()

export const GlassOn = createContext(false)
const useOn = () => useContext(GlassOn)

const base = 'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none'
const sizes = { sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5', md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4', lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]', xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5' }
// Tinted glass takes the colour of the classes it is given; clear glass is a frosted white.
const looks = { tinted: '', clear: 'border border-white/15 bg-white/10 text-white backdrop-blur-md' }

export function GlassButton({ asChild, children, icon, iconPosition = 'end', material = 'clear', size = 'md', className = '', ...rest }: GlassButtonProps) {
  if (useOn()) return <GlassPress {...{ asChild, icon, iconPosition, material, size, className, ...rest }}>{children}</GlassPress>
  const classes = `${base} ${sizes[size]} ${looks[material]} ${className}`
  const content = (label: ReactNode) => (
    <>
      {iconPosition === 'start' && icon}
      {label}
      {iconPosition === 'end' && icon}
    </>
  )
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

export function GlassActionButton(props: GlassActionButtonProps) {
  const [pending, setPending] = useState(false)
  if (useOn()) return <GlassAction {...props} />
  const run = async () => {
    setPending(true)
    try {
      await props.onAction()
    } finally {
      setPending(false)
    }
  }
  return (
    <button type="button" disabled={pending} onClick={run} className={`${base} ${sizes[props.size ?? 'md']} ${looks[props.material ?? 'clear']} ${props.className ?? ''}`}>
      {pending ? (props.pendingLabel ?? props.children) : props.children}
      {props.icon}
    </button>
  )
}

export function GlassCard({ className = '', children, ...rest }: GlassCardProps) {
  if (useOn()) return <GlassPane className={className} {...rest}>{children}</GlassPane>
  return <div className={`rounded-[28px] border border-white/45 bg-[#282828]/60 text-white backdrop-blur-[3px] backdrop-saturate-150 ${className}`}>{children}</div>
}

/** The launcher's tabs (src/components/Tabs.tsx). */
export function Tabs(props: GlassTabsProps<string>) {
  if (useOn()) return <GlassBar {...props} />
  return (
    <div role="group" aria-label={props['aria-label']} className="inline-flex gap-1 rounded-full border border-white/15 bg-[#282828]/50 p-1 backdrop-blur-[8px]">
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === props.value}
          onClick={() => props.onValueChange(option.value)}
          className={`h-10 cursor-pointer rounded-full px-4 text-sm font-medium text-white ${option.value === props.value ? 'bg-white/25' : ''}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked = false }: { checked?: boolean }) {
  if (useOn()) return <GlassToggle label="" color="#34c759" checked={checked} />
  return <span className="inline-block h-7 w-16 rounded-full" style={{ background: checked ? '#34c759' : 'rgb(255 255 255 / .25)' }} />
}

