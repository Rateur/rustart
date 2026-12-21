import { useEffect, useState } from 'react'

import { launchers as loadLaunchers, openLauncher, type Game, type Launcher } from '@/backend'
import { GlassCard } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { message, t } from '@/i18n'

/** The library's store name for each launcher, to count its games. */
const STORE: Record<string, string> = { steam: 'Steam', epic: 'Epic', gog: 'GOG', xbox: 'Xbox', modrinth: 'Modrinth' }

/** The stores installed on this PC: open one, install a game there, and it shows up in the library on its own. */
export function Launchers({ current, games }: { current: Game; games: Game[] }) {
  const [list, setList] = useState<Launcher[]>([])
  useEffect(() => void loadLaunchers().then(setList), [])
  return (
    <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-16 [scrollbar-width:none]" style={{ background: `linear-gradient(${current.c2}, ${current.deep} 70%)` }}>
      <h1 className="text-[44px] leading-tight font-bold tracking-[-0.03em]">{t.launchersTitle}</h1>
      <p className="mt-2 mb-8 max-w-[40em] text-xl text-white/80">{t.launchersHint}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(220px,22vw,300px),1fr))] gap-5">
        {list.map((launcher, i) => (
          <button
            key={launcher.id}
            type="button"
            data-first={i === 0 || undefined}
            className="card cursor-pointer rounded-[28px] text-start"
            onClick={() => openLauncher(launcher).catch((error) => toast.error(message(error)))}
          >
            <GlassCard className="flex h-36 flex-col justify-between rounded-[28px] p-6" tint={0.5} blur={8}>
              <span className="font-display text-[26px] leading-tight font-bold tracking-[-0.02em]">{launcher.name}</span>
              <span className="text-[15px] text-white/80">{t.gamesCount(games.filter((game) => game.store === STORE[launcher.id]).length)}</span>
            </GlassCard>
          </button>
        ))}
      </div>
    </main>
  )
}
