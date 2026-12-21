import type { ReactNode } from 'react'

import type { Palette } from '@/backend'
import { Ambient } from '@/components/Ambient'

type ScreenProps = { colors: Palette; title: string; hint?: string; narrow?: boolean; children: ReactNode }

/** A page under the tabs (Library, Launchers, Settings): the current game's light (`colors`), its title, a line that
 * says what it is for, then what it holds. It scrolls on its own, over a light that stays put. */
export function Screen({ colors, title, hint, narrow, children }: ScreenProps) {
  return (
    <>
      <Ambient mesh={colors.mesh} />
      <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-36 [scrollbar-width:none]">
        <div className={narrow ? 'mx-auto max-w-[880px]' : undefined}>
          <h1 className="text-[44px] leading-tight font-bold tracking-[-0.03em]">{title}</h1>
          {hint && <p className="mt-2 max-w-[40em] text-xl text-white/80">{hint}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </main>
    </>
  )
}
