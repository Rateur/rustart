// The first screen: what Rustart is and the way to get it, then the launcher itself, working, and the stores it reads.

import { REPO, useCopy } from '../copy'
import { Button, DownloadButton, StarIcon } from '../frame'
import { STORES, type Game } from '../games'
import { Launcher } from '../Launcher'
import { Logo } from '../logos'

export function Hero({ game, onGame }: { game: Game; onGame: (game: Game) => void }) {
  const t = useCopy()
  return (
    <section aria-labelledby="title" className="px-(--margin) pb-[clamp(40px,5vw,72px)]">
      <div className="grid gap-x-10 gap-y-7 pt-[clamp(28px,6vh,72px)] pb-[clamp(32px,6vh,64px)] lg:grid-cols-12 lg:items-end">
        <h1 id="title" className="text-[clamp(44px,6.6vw,108px)] leading-[0.95] tracking-[-0.03em] lg:col-span-7">{t.title}</h1>
        <div className="lg:col-span-5">
          <p className="max-w-[44ch]">{t.lead}</p>
          <div className="mt-6">
            <DownloadButton heading="h2">
              <Button href={REPO} icon={<StarIcon />} quiet>{t.starOnGitHub}</Button>
            </DownloadButton>
          </div>
          {/* Over the game's light, small type stays near-white: AA over the brightest of them. */}
          <p className="mt-4 text-small text-cream/90">{t.note}</p>
        </div>
      </div>
      <figure className="m-0">
        <Launcher game={game} onGame={onGame} />
        <figcaption className="mt-3 text-small text-cream/90">{t.demo}</figcaption>
      </figure>
      <div className="mt-[clamp(32px,4vw,56px)] flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-10">
        <p className="m-0 shrink-0 text-small text-cream/90">{t.worksWith}</p>
        <ul className="flex flex-wrap items-center gap-x-[clamp(20px,3vw,48px)] gap-y-3">
          {STORES.map((store) => (
            <li key={store.key} className="display flex items-center gap-2.5 text-[clamp(18px,1.6vw,24px)] font-bold tracking-[-0.02em]">
              <Logo name={store.logo} className="size-[1.1em]" />
              {store.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
