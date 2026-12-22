import { CloudDownloadIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'

import { art, hasPassword, unlock, type Game, type Palette } from '@/backend'
import { LateGlass } from '@/components/LateGlass'
import { Tabs } from '@/components/Tabs'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { PadInput } from '@/components/PadInput'
import { PasswordField, passwordsDiffer } from '@/components/PasswordField'
import { Screen } from '@/components/Screen'
import { refreshGlass } from '@/glass'
import { genre, t } from '@/i18n'
import { report } from '@/notify'
import { newest } from '@/useLibrary'

type Filter = 'all' | 'favorites' | 'hidden'

/** How wide a cover shows, for the browser to choose its file: the grid's columns, a little stretched. */
const COVER = 'clamp(150px, 16vw, 260px)'

/** What the store and genre selects hold for "no filter": a value no store or genre has. */
const ALL = '*'

/** The orders the library can take. Each one names its direction, so the list says what it does. */
const SORTS = {
  recent: newest,
  forgotten: (a: Game, b: Game) => a.lastPlayed - b.lastPlayed,
  'name-az': (a: Game, b: Game) => a.name.localeCompare(b.name, t.locale),
  'name-za': (a: Game, b: Game) => b.name.localeCompare(a.name, t.locale),
  'most-played': (a: Game, b: Game) => b.playtime - a.playtime,
  'least-played': (a: Game, b: Game) => a.playtime - b.playtime,
}
type Sort = keyof typeof SORTS

type LibraryProps = { colors: Palette; games: Game[]; unlocked: Game[] | null; onUnlock: (games: Game[] | null) => void; onOpen: (game: Game) => void }

export function Library({ colors, games: visible, unlocked, onUnlock, onOpen }: LibraryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [store, setStore] = useState(ALL)
  const [kind, setKind] = useState(ALL)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  // Other covers now lie under the bar's glass.
  useEffect(refreshGlass, [filter, store, kind, query, sort])
  const [asking, setAsking] = useState<'create' | 'enter' | null>(null)
  // Runs once, as the library opens: it locks the hidden games again, so their password is asked at each opening.
  // They stay open while the user is elsewhere: a hidden game opened from here still shows on Home.
  useEffect(() => onUnlock(null), [onUnlock])
  const source = filter === 'hidden' ? (unlocked ?? []) : visible
  const stores = [...new Set(source.map((game) => game.store))]
  const kinds = [...new Set(source.flatMap((game) => game.genres))].sort((a, b) => genre(a).localeCompare(genre(b), t.locale))
  const games = source.filter(
    (game) =>
      (filter !== 'favorites' || game.favorite) &&
      (store === ALL || game.store === store) &&
      (kind === ALL || game.genres.includes(kind)) &&
      game.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  // Ties, such as games never played, by name.
  games.sort((a, b) => SORTS[sort](a, b) || a.name.localeCompare(b.name, t.locale))
  // The filter that asked for the password: the focus goes back to it.
  const asked = useRef<Element | null>(null)
  const pick = async (next: Filter) => {
    if (next !== 'hidden' || unlocked) return setFilter(next)
    asked.current = document.activeElement
    setAsking((await hasPassword()) ? 'enter' : 'create')
  }
  return (
    <>
      <Screen colors={colors} title={t.library}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(150px,16vw,230px),1fr))] gap-x-6 gap-y-8">
          {games.map((game, i) => (
            <button key={game.id} type="button" data-first={i === 0 || undefined} onClick={() => onOpen(game)} className="card group cursor-pointer rounded-[24px] text-start">
              <span className="block overflow-hidden rounded-[24px] bg-white/5">
                <img src={art(game, 'card')} srcSet={`${art(game, 'card-small')} 340w, ${art(game, 'card')} 600w`} sizes={COVER} alt="" crossOrigin="anonymous" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-glide group-hover:scale-105 group-focus-visible:scale-105" />
              </span>
              <span className="mt-3 flex items-start gap-2 px-1 leading-snug">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-semibold">{game.name}</span>
                  <span className="block text-[14px] text-white/75">{game.store}</span>
                </span>
                {!game.installed && <HugeiconsIcon icon={CloudDownloadIcon} aria-label={t.toInstall} className="mt-0.5 size-5 shrink-0" />}
              </span>
            </button>
          ))}
        </div>
        {games.length === 0 && (
          <p className="text-xl">{source.length ? t.noMatch : t.noHidden}</p>
        )}
      </Screen>
      {/* The bar reads over the covers on a shade of the page, with or without the glass. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-56 bg-linear-to-t from-black/75 via-black/65 to-transparent" />
      <div className="absolute inset-x-0 bottom-7 z-20 flex flex-wrap items-end justify-center gap-3 px-5">
        <LateGlass>
          <Tabs
            aria-label={t.filter}
            value={filter}
            onValueChange={(next) => pick(next as Filter)}
            options={[{ value: 'all', label: t.all }, { value: 'favorites', label: t.favorites }, { value: 'hidden', label: t.hiddenGames }]}
          />
          <GlassSelect
            className="w-56"
            label={<span className="sr-only">{t.store}</span>}
            value={store}
            onValueChange={(next) => setStore(next ?? ALL)}
            options={[{ value: ALL, label: t.allStores }, ...stores.map((name) => ({ value: name, label: name }))]}
          />
          {kinds.length > 0 && (
            <GlassSelect
              className="w-52"
              label={<span className="sr-only">{t.genre}</span>}
              value={kind}
              onValueChange={(next) => setKind(next ?? ALL)}
              options={[{ value: ALL, label: t.allGenres }, ...kinds.map((key) => ({ value: key, label: genre(key) }))]}
            />
          )}
          <GlassSelect
            className="w-72"
            label={<span className="sr-only">{t.sort}</span>}
            value={sort}
            onValueChange={(next) => setSort(next as Sort)}
            options={(Object.keys(SORTS) as Sort[]).map((key) => ({ value: key, label: t.sorts[key] }))}
          />
          <PadInput size="lg" className="w-64" aria-label={t.searchLabel} placeholder={t.search} clearLabel={t.clear} start={<HugeiconsIcon icon={Search01Icon} className="size-5" />} value={query} onValueChange={(next) => setQuery(String(next))} />
        </LateGlass>
      </div>
      <Unlock
        mode={asking}
        from={asked}
        onClose={() => setAsking(null)}
        onUnlock={(games) => {
          onUnlock(games)
          setFilter('hidden')
        }}
      />
    </>
  )
}

type UnlockProps = { mode: 'create' | 'enter' | null; from: RefObject<Element | null>; onClose: () => void; onUnlock: (games: Game[]) => void }

/** The hidden games' password: chosen the first time, then given at each opening. */
function Unlock({ mode, from, onClose, onUnlock }: UnlockProps) {
  const create = mode === 'create'
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (create && passwordsDiffer(form, 'password')) return
    try {
      onUnlock(await unlock(String(form.get('password'))))
      onClose()
    } catch (error) {
      report(error)
    }
  }
  return (
    <GlassDialog open={mode !== null} onOpenChange={(open) => open || onClose()}>
      <GlassDialogContent finalFocus={() => from.current as HTMLElement | null}>
        <GlassDialogTitle>{create ? t.createPassword : t.enterPassword}</GlassDialogTitle>
        <GlassDialogDescription>{create ? t.createPasswordHint : t.enterPasswordHint}</GlassDialogDescription>
        <form onSubmit={submit}>
          <div className="mt-4 flex flex-col gap-3">
            <PasswordField name="password" label={t.password} autoFocus />
            {create && <PasswordField name="confirm" label={t.confirmPassword} />}
          </div>
          <GlassDialogFooter>
            <GlassDialogClose>{t.cancel}</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" className="bg-white! text-neutral-900!">
              {create ? t.save : t.open}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}
