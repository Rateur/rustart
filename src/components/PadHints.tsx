import type { ReactNode } from 'react'

import { GlassCard } from '@/components/liquid-glass'
import { t } from '@/i18n'

const symbol = (shape: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="size-6">{shape}</svg>

/** The buttons as each controller writes them. */
const BUTTONS = {
  xbox: { tabs: 'LB RB', select: 'A', back: 'B' },
  playstation: { tabs: 'L1 R1', select: symbol(<path d="M8 8l8 8M16 8l-8 8" />), back: symbol(<circle cx="12" cy="12" r="5" />) },
}

/** What the controller's buttons do, while one is in use; a narrow window has no room for it beside the tabs. */
export function PadHints({ pad }: { pad: keyof typeof BUTTONS }) {
  const { tabs, select, back } = BUTTONS[pad]
  return (
    <div aria-hidden className="absolute top-7 left-gutter z-20 max-[1120px]:hidden">
      <GlassCard className="flex h-12 items-center gap-5 rounded-full px-5 text-[15px] font-medium" tint={0.5} blur={8}>
        <span><b className="font-semibold">{tabs}</b> {t.tab}</span>
        {[{ button: select, label: t.select }, { button: back, label: t.back }].map(({ button, label }) => (
          <span key={label} className="flex items-center gap-1.5">
            <span className="grid size-6 place-items-center rounded-full bg-white/20 text-[13px] font-semibold">{button}</span>
            {label}
          </span>
        ))}
      </GlassCard>
    </div>
  )
}
