// The stores whose games Rustart reads, each with its games stacked like the logo's panes, then the launchers its
// Launchers tab opens besides them.

import { useState } from 'react'

import { useCopy } from '../copy'
import { art, cardHeight, covers, games, STORES, type Game, type Store } from '../games'
import { Logo } from '../logos'
import { rise } from './rise'

// The launchers the Launchers tab opens besides the stores (launchers.rs).
const LAUNCHERS = ['EA app', 'Ubisoft Connect', 'Battle.net', 'Rockstar Games', 'Microsoft Store', 'Minecraft Launcher', 'HoYoPlay', 'GRYPHLINK']

const of = (store: Store) => games.filter((game) => game.store === store)

/** A store's games stacked like the logo's panes: each one 82/640 of the box down and right of the one behind it, the
 * gap between them cut out of the ground, and dimmer the further back. */
function Stack({ of: list, className = '' }: { of: Game[]; className?: string }) {
  const panes = list.slice(0, 3)
  const depth = [1, 0.7, 0.45]
  return (
    <div aria-hidden className={`relative aspect-[1/1.372] ${className}`}>
      {panes.map((game, i) => {
        // The front pane always stands in the front place, whatever the number of panes.
        const place = 2 - i
        return (
          <img
            key={game.id}
            src={art(game, 'card')}
            {...covers(game)}
            alt=""
            loading="lazy"
            width={450}
            height={cardHeight(game)}
            className="absolute aspect-[2/3] w-[74.4%] rounded-[8%/5.33%] object-cover outline-[clamp(4px,0.9vw,12px)] outline-ink transition-[filter] duration-300"
            style={{ left: `${place * 12.8}%`, top: `${place * 9.33}%`, zIndex: 3 - i, filter: `brightness(${depth[i]})`, outlineStyle: i < panes.length - 1 ? 'solid' : 'none' }}
          />
        )
      })}
    </div>
  )
}

export function Stores() {
  const t = useCopy()
  const s = t.stores
  const [picked, setActive] = useState<(typeof STORES)[number]>()
  const active = picked ?? STORES[0]
  return (
    <section id="stores" aria-labelledby="stores-title" className="deferred pt-section px-(--margin)">
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <h2 id="stores-title" {...rise(0)} className="text-heading lg:col-span-6">{s.title}</h2>
        <p {...rise(1)} className="max-w-[46ch] lg:col-span-5 lg:col-start-8">{s.lead}</p>
      </div>
      <div className="mt-[clamp(40px,5vw,80px)] grid gap-x-10 lg:grid-cols-12">
        <ul className="grid gap-[clamp(28px,3vw,40px)] lg:col-span-7 lg:gap-[clamp(8px,1.4vw,20px)]">
          {STORES.map((store, i) => (
            <li key={store.key} {...rise(i)} className="grid grid-cols-[1fr_auto] items-end gap-x-5 lg:block">
              {/* Pointing or focusing a store shows its games at the right, as the launcher's own shelf would. */}
              <button
                type="button"
                onPointerEnter={() => setActive(store)}
                onFocus={() => setActive(store)}
                onClick={() => setActive(store)}
                aria-pressed={store === active}
                className={`group block min-w-0 cursor-default text-start transition-colors duration-200 lg:hover:text-cream ${store === active ? '' : 'lg:text-cream/50'}`}
              >
                <span className="display flex items-center gap-[0.22em] text-[clamp(34px,6.6vw,108px)] leading-[1.02] font-extrabold tracking-[-0.045em] [font-stretch:112%] lg:whitespace-nowrap">
                  <Logo name={store.logo} className="size-[0.66em] shrink-0" />
                  {store.name}
                </span>{' '}
                {/* One string, and a space before it: the button reads "Steam Reads libraryfolders.vdf…". */}
                <span className={`mt-1 block text-small text-soft transition-colors duration-200 lg:mt-0 ${store === active ? '' : 'lg:text-soft/75'}`}>
                  {`${s.reads} ${s.list[store.key]}`}
                </span>
              </button>
              <Stack of={of(store.store)} className="w-[clamp(72px,22vw,120px)] lg:hidden" />
            </li>
          ))}
        </ul>
        <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
          <div className="sticky top-[12vh]">
            <Stack key={active.key} of={of(active.store)} className={`w-full ${picked ? 'stack-in' : ''}`} />
            <p className="mt-5 text-small text-soft">{of(active.store).map((game) => game.name).join(' · ')}</p>
          </div>
        </div>
      </div>
      <div className="mt-[clamp(72px,8vw,128px)] grid gap-x-10 gap-y-6 lg:grid-cols-12">
        <h3 {...rise(0)} className="display text-subtitle font-bold lg:col-span-5">{s.others}</h3>
        <div {...rise(1)} className="lg:col-span-7">
          <p className="max-w-[56ch]">{s.othersText}</p>
          <a href={`${t.paths.docs}stores/`} className="link mt-3 inline-block font-semibold">{s.detail}</a>
          <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 font-semibold text-soft">
            {LAUNCHERS.map((name) => (
              <li key={name} className="flex items-center gap-2">
                <Logo name={name} className="size-5" />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-[clamp(56px,6vw,96px)] grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <p {...rise(0)} className="max-w-[44ch] lg:col-span-5">{s.art}</p>
        <p {...rise(1)} className="max-w-[44ch] lg:col-span-5 lg:col-start-8">{s.launch}</p>
      </div>
    </section>
  )
}
