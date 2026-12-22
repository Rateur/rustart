import { CloudDownloadIcon, FolderOpenIcon, PlayIcon, StarIcon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'

import { art, launch, openFolder, type Game, type Program } from '@/backend'
import { LateGlass } from '@/components/LateGlass'
import { GlassActionButton, GlassButton } from '@/components/liquid-glass'
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import { Toggle } from '@/components/Toggle'
import { refreshPanel } from '@/glass'
import { duration, lastPlayed, size, t } from '@/i18n'
import { notify, report } from '@/notify'

/** How many games the shelf holds, the one shown included. */
const SHELF = 7

type HomeProps = {
  game: Game
  games: Game[]
  hidden: boolean
  onHide: () => void
  onShow: () => void
  onFavorite: (favorite: boolean) => void
  onPick: (game: Game) => void
  programs: Program[]
  onProgram: (program: Program, close: boolean) => void
  onPrograms: () => void
  onPlaying: () => void
}

export function Home({ game, games, hidden, onHide, onShow, onFavorite, onPick, programs, onProgram, onPrograms, onPlaying }: HomeProps) {
  const [step, setStep] = useState('')
  const toClose = programs.filter((program) => program.close)
  // Favourites first, then the most recently played.
  const recent = [...games.filter((one) => one.favorite), ...games.filter((one) => one.lastPlayed && !one.favorite)].slice(0, SHELF)
  const current = (one: Game) => one.id === game.id
  const shelf = recent.some(current) ? recent : [game, ...recent.slice(0, SHELF - 1)]
  const when = lastPlayed(game.lastPlayed)
  const facts = [
    !game.installed ? t.notInstalled(game.store) : when ? t.played(game.store, when) : game.store,
    game.playtime ? t.playtime(duration(game.playtime)) : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <main className="absolute inset-0 flex flex-col justify-end gap-10 px-gutter pb-10">
      <section>
        <h1 className="display-title max-w-[15em] text-balance">{game.name}</h1>
        <p role="status" className="mt-3 text-xl text-white/85">{step || facts}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <LateGlass>
            {game.installed ? (
              <>
                <GlassActionButton
                  data-play=""
                  resetKey={game.id}
                  size="lg"
                  material="tinted"
                  className="bg-white text-[17px] text-black"
                  icon={<HugeiconsIcon icon={PlayIcon} />}
                  pendingLabel={t.preparing}
                  successLabel={t.started}
                  onAction={async () => {
                    const refused = await launch(game).catch((error) => {
                      report(error)
                      throw error
                    })
                    setStep(t.openingWith(game.store))
                    if (refused.length) notify('info', t.stillOpen(refused))
                  }}
                  sweep={{ from: 'center', colors: [game.deep, game.c1, game.s2, game.light], change: onPlaying }}
                >
                  {t.play}
                </GlassActionButton>
                <Programs programs={programs} onChange={onProgram} onOpen={onPrograms} count={toClose.length} />
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-(--glass-tint) text-[17px]"
                  icon={<HugeiconsIcon icon={hidden ? ViewIcon : ViewOffSlashIcon} />}
                  onClick={hidden ? onShow : onHide}
                >
                  {hidden ? t.show : t.hide}
                </GlassButton>
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-(--glass-tint) text-[17px]"
                  icon={<HugeiconsIcon icon={StarIcon} />}
                  onClick={() => onFavorite(!game.favorite)}
                >
                  {game.favorite ? t.removeFavorite : t.addFavorite}
                </GlassButton>
                {game.hasFolder && (
                  <GlassButton
                    size="lg"
                    material="tinted"
                    className="bg-(--glass-tint) text-[17px]"
                    icon={<HugeiconsIcon icon={FolderOpenIcon} />}
                    onClick={() => openFolder(game).catch(report)}
                  >
                    {t.openFolder}
                  </GlassButton>
                )}
              </>
            ) : (
              <GlassButton
                data-play=""
                size="lg"
                material="tinted"
                className="bg-white text-[17px] text-black"
                icon={<HugeiconsIcon icon={CloudDownloadIcon} />}
                onClick={() => notify('info', t.installHint(game.store, game.name))}
              >
                {t.installWith(game.store)}
              </GlassButton>
            )}
          </LateGlass>
        </div>
      </section>

      <section aria-label={t.continuePlaying}>
        <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.015em]">{t.continuePlaying}</h2>
        {/* The negative margin leaves room for the zoom and the focus ring. */}
        <div className="-m-3 flex gap-4 overflow-x-auto p-3 [scrollbar-width:none]">
          {shelf.map((one) => (
            <button
              key={one.id}
              type="button"
              data-first={current(one) || undefined}
              aria-label={one.name}
              aria-current={current(one)}
              onFocus={() => onPick(one)}
              // The focus already picked the game: confirming goes to Play, so nothing launches by mistake.
              onClick={() => document.querySelector<HTMLElement>('[data-play]')?.focus()}
              className={`card relative isolate h-[clamp(120px,20vh,176px)] min-w-[120px] basis-0 cursor-pointer overflow-hidden rounded-[22px] bg-white/5 transition-[flex-grow] duration-300 ease-glide ${current(one) ? 'grow-[2.1] after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_3px_#fff]' : 'grow'}`}
            >
              <img src={art(one, 'thumb')} alt="" crossOrigin="anonymous" className={`absolute inset-0 -z-10 size-full object-cover ${current(one) ? '' : 'brightness-90'}`} style={{ objectPosition: '68% 50%' }} />
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

type ProgramsProps = { programs: Program[]; onChange: (program: Program, close: boolean) => void; onOpen: () => void; count: number }

function Programs({ programs, onChange, onOpen, count }: ProgramsProps) {
  return (
    <GlassPopover
      onOpenChange={(open) => {
        if (!open) return
        onOpen()
        refreshPanel()
      }}
    >
      <GlassPopoverTrigger data-glass-fill="" className="bg-(--glass-tint)! text-[17px]">{t.closes(count)}</GlassPopoverTrigger>
      <GlassPopoverContent over="edge" side="top" className="w-[23rem] rounded-[30px] p-5 [--room:var(--available-height)]">
        <GlassPopoverTitle className="text-lg">{t.closeTitle}</GlassPopoverTitle>
        <GlassPopoverDescription>{t.closeDescription}</GlassPopoverDescription>
        {/* Out to the panel's edges: the glass switches draw a little past their own box. */}
        <ul className="-mx-5 my-3 max-h-[min(26rem,calc(var(--room)-11rem))] overflow-x-hidden overflow-y-auto px-5 [scrollbar-width:thin]">
          {programs.map((program) => (
            <li key={program.path} className="flex h-11 items-center gap-3 text-[15px]">
              <span className="min-w-0 flex-1 truncate font-medium">{program.name}</span>
              <span className="text-[13px] opacity-75 tabular-nums">{size(program.memory)}</span>
              <Toggle label={program.name} checked={program.close} onChange={(close) => onChange(program, close)} />
            </li>
          ))}
        </ul>
        <GlassPopoverClose variant="solid">{t.done}</GlassPopoverClose>
      </GlassPopoverContent>
    </GlassPopover>
  )
}

/** Home on a PC with no game installed yet: where to get one. */
export function NoGames({ onLaunchers }: { onLaunchers: () => void }) {
  return (
    <main className="absolute inset-0 flex flex-col justify-end gap-3 px-gutter pb-24">
      <h1 className="display-title">{t.noGames}</h1>
      <p className="max-w-[40em] text-xl text-white/85">{t.noGamesHint}</p>
      <GlassButton data-first="" size="lg" material="tinted" className="mt-4 self-start bg-white text-[17px] text-black" onClick={onLaunchers}>
        {t.seeLaunchers}
      </GlassButton>
    </main>
  )
}
