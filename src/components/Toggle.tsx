import { useState } from 'react'

import { settings } from '@/backend'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { glassReady } from '@/glass'

type ToggleProps = { label: string; checked: boolean; onChange: (on: boolean) => void }

/** An on/off switch, named for screen readers and the controller's focus. The glass switch is drawn in WebGL2, which
 * Rustart turns off with the liquid glass: then, or until the glass is ready, it is a plain switch of the same size. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  // Chosen once: a switch that changed kind under a press would lose the focus.
  const [glass] = useState(() => settings.glass && glassReady())
  if (!glass)
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="relative h-7 w-16 shrink-0 cursor-pointer rounded-full bg-white/25 transition-colors duration-200 outline-none motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 focus-visible:ring-offset-black aria-checked:bg-[#34c759]"
      >
        <span aria-hidden className={`absolute top-0.5 left-0.5 h-6 w-[38px] rounded-full bg-white shadow-md transition-transform duration-200 ease-glide motion-reduce:transition-none ${checked ? 'translate-x-[22px]' : ''}`} />
      </button>
    )
  return (
    <span aria-label={label} role="group">
      <Switch label="" color="#34c759" checked={checked} onChange={onChange} />
    </span>
  )
}
