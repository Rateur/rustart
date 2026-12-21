import { useEffect, useState } from 'react'

import { art, launcherIcon, launchers as loadLaunchers, openLauncher, type Game, type Launcher, type Palette } from '@/backend'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Screen } from '@/components/Screen'
import { message, t } from '@/i18n'

/** The library's store name for each launcher, to count its games and pick its banner. */
const STORE: Record<string, string> = { steam: 'Steam', epic: 'Epic', gog: 'GOG', xbox: 'Xbox', modrinth: 'Modrinth' }

/** The stores installed on this PC: open one, install a game there, and it shows up in the library on its own. */
export function Launchers({ colors, games, onGame }: { colors: Palette; games: Game[]; onGame: (game: Game) => void }) {
  const [list, setList] = useState<Launcher[]>([])
  useEffect(() => void loadLaunchers().then(setList), [])
  return (
    <Screen colors={colors} title={t.launchersTitle} hint={t.launchersHint}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(260px,26vw,380px),1fr))] gap-6">
        {list.map((launcher, i) => {
          const own = games.filter((game) => game.store === STORE[launcher.id])
          return <Tile key={launcher.id} launcher={launcher} count={own.length} banner={own[0]} first={i === 0} onGame={onGame} />
        })}
      </div>
    </Screen>
  )
}

type TileProps = { launcher: Launcher; count: number; banner?: Game; first: boolean; onGame: (game: Game) => void }

/** A launcher as a banner: its latest game's art, or its own icon spread into light, under a bar of glass. Its two
 * actions say what they do: see that game in Rustart, or open the launcher. */
function Tile({ launcher, count, banner, first, onGame }: TileProps) {
  const icon = launcherIcon(launcher)
  const zoom = 'transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-has-[:focus-visible]:scale-105'
  return (
    <article aria-label={launcher.name} className="group relative isolate aspect-[16/9] overflow-hidden rounded-[28px] bg-white/5">
      {banner ? (
        <img src={art(banner, 'thumb')} alt="" crossOrigin="anonymous" loading="lazy" className={`absolute inset-0 -z-10 size-full object-cover ${zoom}`} />
      ) : (
        <span aria-hidden className="absolute inset-0 -z-10 bg-[#0B0B0F]">
          <img src={icon} alt="" crossOrigin="anonymous" className="absolute top-1/2 left-1/2 size-[140%] -translate-1/2 object-contain opacity-60 blur-3xl saturate-150" />
          <img src={icon} alt="" crossOrigin="anonymous" className={`absolute top-[38%] left-1/2 size-[34%] -translate-1/2 object-contain drop-shadow-[0_12px_30px_rgb(0_0_0/0.45)] ${zoom}`} />
        </span>
      )}
      <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/55 via-black/10 to-transparent" />
      {banner && (
        <GlassButton size="sm" material="tinted" className="absolute top-3 left-3 max-w-[calc(100%-24px)] bg-(--glass-tint)" onClick={() => onGame(banner)}>
          <span className="truncate">{t.seeGame(banner.name)}</span>
        </GlassButton>
      )}
      <GlassCard className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-[20px] py-2.5 pr-2.5 pl-3.5" tint={0.42} blur={10}>
        <img src={icon} alt="" crossOrigin="anonymous" className="size-10 shrink-0 object-contain" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[20px] leading-tight font-bold tracking-[-0.015em]">{launcher.name}</span>
          <span className="block text-[14px] text-white/80">{t.gamesCount(count)}</span>
        </span>
        <GlassButton
          data-first={first || undefined}
          size="md"
          material="tinted"
          className="bg-white text-black"
          onClick={() => openLauncher(launcher).catch((error) => toast.error(message(error)))}
        >
          {t.open}
        </GlassButton>
      </GlassCard>
    </article>
  )
}
