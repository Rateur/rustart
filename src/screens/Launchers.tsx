import { useEffect, useState } from 'react'

import { art, launcherIcon, launchers as loadLaunchers, openLauncher, type Game, type Launcher } from '@/backend'
import { GlassCard } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { message, t } from '@/i18n'

/** The library's store name for each launcher, to count its games and pick its banner. */
const STORE: Record<string, string> = { steam: 'Steam', epic: 'Epic', gog: 'GOG', xbox: 'Xbox', modrinth: 'Modrinth' }

/** The stores installed on this PC: open one, install a game there, and it shows up in the library on its own. */
export function Launchers({ current, games }: { current: Game; games: Game[] }) {
  const [list, setList] = useState<Launcher[]>([])
  useEffect(() => void loadLaunchers().then(setList), [])
  return (
    <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-16 [scrollbar-width:none]" style={{ background: `linear-gradient(${current.c2}, ${current.deep} 70%)` }}>
      <h1 className="text-[44px] leading-tight font-bold tracking-[-0.03em]">{t.launchersTitle}</h1>
      <p className="mt-2 mb-8 max-w-[40em] text-xl text-white/80">{t.launchersHint}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(260px,26vw,380px),1fr))] gap-6">
        {list.map((launcher, i) => {
          const own = games.filter((game) => game.store === STORE[launcher.id])
          return <Tile key={launcher.id} launcher={launcher} count={own.length} banner={own[0]} first={i === 0} />
        })}
      </div>
    </main>
  )
}

/** A launcher as a banner: its latest game's art, or its own icon spread into light, under a bar of glass. */
function Tile({ launcher, count, banner, first }: { launcher: Launcher; count: number; banner?: Game; first: boolean }) {
  const icon = launcherIcon(launcher)
  return (
    <button
      type="button"
      data-first={first || undefined}
      className="card group relative isolate aspect-[16/9] cursor-pointer overflow-hidden rounded-[28px] text-start"
      onClick={() => openLauncher(launcher).catch((error) => toast.error(message(error)))}
    >
      {banner ? (
        <img src={art(banner, 'thumb')} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-focus-visible:scale-105" />
      ) : (
        <span aria-hidden className="absolute inset-0 -z-10 bg-[#0B0B0F]">
          <img src={icon} alt="" className="absolute top-1/2 left-1/2 size-[140%] -translate-1/2 object-contain opacity-60 blur-3xl saturate-150" />
          <img src={icon} alt="" className="absolute top-[38%] left-1/2 size-[34%] -translate-1/2 object-contain drop-shadow-[0_12px_30px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-110 group-focus-visible:scale-110" />
        </span>
      )}
      <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/55 via-black/10 to-transparent" />
      <GlassCard className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-[20px] px-3.5 py-3" tint={0.42} blur={10}>
        <img src={icon} alt="" className="size-10 shrink-0 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[20px] leading-tight font-bold tracking-[-0.015em]">{launcher.name}</span>
          <span className="block text-[14px] text-white/80">{t.gamesCount(count)}</span>
        </span>
      </GlassCard>
    </button>
  )
}
