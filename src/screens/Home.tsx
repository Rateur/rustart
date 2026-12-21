import { CloudDownloadIcon, PlayIcon, ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'

import { art, launch, type Game, type Program } from '@/backend'
import { GlassActionButton, GlassButton } from '@/components/liquid-glass'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import { toast } from '@/components/liquid-glass/glass-toast'

export type HomeProps = {
  game: Game
  games: Game[]
  hidden: boolean
  onHide: () => void
  onShow: () => void
  onPick: (game: Game) => void
  programs: Program[]
  onProgram: (program: Program, close: boolean) => void
  onPrograms: () => void
  onPlaying: () => void
}

export function Home({ game, games, hidden, onHide, onShow, onPick, programs, onProgram, onPrograms, onPlaying }: HomeProps) {
  const [step, setStep] = useState('')
  const toClose = programs.filter((program) => program.close)
  const recent = games.filter((one) => one.last).slice(0, 7)
  const shelf = recent.includes(game) ? recent : [game, ...recent.slice(0, 6)]
  const facts = !game.installed ? `${game.store}, pas encore installé` : game.last ? `${game.store}, joué ${game.last}` : game.store

  return (
    <main className="absolute inset-0 flex flex-col justify-end gap-10 px-[clamp(20px,5vw,80px)] pb-10">
      <section>
        <h1 className="max-w-[15em] text-[clamp(40px,5.4vw,84px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">{game.name}</h1>
        <p role="status" className="mt-3 text-xl text-white/85">{step || facts}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          {game.installed ? (
            <>
              <GlassActionButton
                data-play=""
                key={game.id}
                size="lg"
                material="tinted"
                className="bg-white text-[17px] text-black"
                icon={<HugeiconsIcon icon={PlayIcon} />}
                pendingLabel="Préparation"
                successLabel="C’est parti"
                onAction={async () => {
                  const refused = await launch(game, setStep)
                  if (refused.length) toast.info(`Resté${refused.length > 1 ? 's' : ''} ouvert${refused.length > 1 ? 's' : ''} : ${refused.join(', ')}`, { description: 'Ils n’ont pas voulu se fermer, sans doute pour garder ton travail.' })
                }}
                sweep={{ from: 'center', colors: [game.deep, game.c1, game.s2, game.light], change: onPlaying }}
              >
                Jouer
              </GlassActionButton>
              <Programs programs={programs} onChange={onProgram} onOpen={onPrograms} count={toClose.length} />
              <GlassButton
                size="lg"
                data-glass-fill=""
                className="bg-(--glass-tint)! text-[17px]"
                icon={<HugeiconsIcon icon={hidden ? ViewIcon : ViewOffSlashIcon} />}
                onClick={hidden ? onShow : onHide}
              >
                {hidden ? 'Afficher' : 'Masquer'}
              </GlassButton>
            </>
          ) : (
            <GlassButton
              data-play=""
              size="lg"
              material="tinted"
              className="bg-white text-[17px] text-black"
              icon={<HugeiconsIcon icon={CloudDownloadIcon} />}
              onClick={() => toast.info(`Ouverture de ${game.store}`, { description: `L’installation de ${game.name} se fait dans ${game.store}.` })}
            >
              Installer avec {game.store}
            </GlassButton>
          )}
        </div>
      </section>

      <section aria-label="Reprendre">
        <h2 className="mb-3 text-[22px] font-semibold tracking-[-0.015em]">Reprendre</h2>
        {/* The negative margin leaves room for the zoom and the focus ring. */}
        <div className="-m-3 flex gap-4 overflow-x-auto p-3 [scrollbar-width:none]">
          {shelf.map((one, i) => (
            <button
              key={one.id}
              type="button"
              data-first={i === 0 || undefined}
              aria-label={one.name}
              aria-current={one === game}
              onFocus={() => onPick(one)}
              // The focus already picked the game: confirming goes to Play, so nothing launches by mistake.
              onClick={() => document.querySelector<HTMLElement>('[data-play]')?.focus()}
              className={`card relative isolate h-[clamp(120px,20vh,176px)] min-w-[120px] basis-0 cursor-pointer overflow-hidden rounded-[22px] transition-[flex-grow,box-shadow] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${one === game ? 'grow-[2.1] shadow-[inset_0_0_0_3px_#fff]' : 'grow'}`}
            >
              <img src={art(one, 'thumb')} alt="" className={`absolute inset-0 -z-10 size-full object-cover ${one === game ? '' : 'brightness-90'}`} style={{ objectPosition: '68% 50%' }} />
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

const memory = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go` : `${Math.round(bytes / 1e6)} Mo`)

type ProgramsProps = { programs: Program[]; onChange: (program: Program, close: boolean) => void; onOpen: () => void; count: number }

function Programs({ programs, onChange, onOpen, count }: ProgramsProps) {
  return (
    <GlassPopover onOpenChange={(open) => open && onOpen()}>
      <GlassPopoverTrigger data-glass-fill="" className="bg-(--glass-tint)! text-[17px]">{count ? `Ferme ${count} programme${count > 1 ? 's' : ''}` : 'Ne ferme rien'}</GlassPopoverTrigger>
      <GlassPopoverContent className="w-[23rem] rounded-[30px] p-5">
        <GlassPopoverTitle className="text-lg">Fermer avant de jouer</GlassPopoverTitle>
        <GlassPopoverDescription>Les programmes ouverts, du plus gourmand au plus léger. Ceux que tu coches se ferment au lancement et sont rouverts à la fin.</GlassPopoverDescription>
        <ul className="my-3">
          {programs.map((program) => (
            <li key={program.path} className="flex h-11 items-center gap-3 text-[15px]">
              <span className="min-w-0 flex-1 truncate font-medium">{program.name}</span>
              <span className="text-[13px] opacity-75 tabular-nums">{memory(program.memory)}</span>
              <span aria-label={program.name} role="group">
                <Switch label="" color="#34c759" checked={program.close} onChange={(close) => onChange(program, close)} />
              </span>
            </li>
          ))}
        </ul>
        <GlassPopoverClose variant="solid">Terminé</GlassPopoverClose>
      </GlassPopoverContent>
    </GlassPopover>
  )
}
