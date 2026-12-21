import type { ReactNode } from 'react'

import type { Palette } from '@/backend'

type ScreenProps = { colors: Palette; title: string; hint?: string; narrow?: boolean; children: ReactNode }

/** A page under the tabs (Library, Launchers, Settings): the current game's colours (`colors`) fading down, its title, a line
 * that says what it is for, then what it holds. It scrolls on its own. */
export function Screen({ colors, title, hint, narrow, children }: ScreenProps) {
  return (
    <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-36 [scrollbar-width:none]" style={{ background: `linear-gradient(${colors.c2}, ${colors.deep} 70%)` }}>
      <div className={narrow ? 'mx-auto max-w-[880px]' : undefined}>
        <h1 className="text-[44px] leading-tight font-bold tracking-[-0.03em]">{title}</h1>
        {hint && <p className="mt-2 max-w-[40em] text-xl text-white/80">{hint}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </main>
  )
}
