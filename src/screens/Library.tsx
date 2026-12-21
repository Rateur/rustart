import { CloudDownloadIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type FormEvent } from 'react'

import { art, hasPassword, unlock, type Game, type Palette } from '@/backend'
import { Tabs } from '@/components/Tabs'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { toast } from '@/components/liquid-glass/glass-toast'
import { Screen } from '@/components/Screen'
import { refreshGlass } from '@/glass'
import { genre, message, t } from '@/i18n'

type Filter = 'all' | 'favorites' | 'hidden'

/** The orders the library can take. Each one names its direction, so the list says what it does. */
const SORTS = {
  recent: (a: Game, b: Game) => b.lastPlayed - a.lastPlayed,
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
  const [store, setStore] = useState<string | null>('all')
  const [kind, setKind] = useState<string | null>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  // Other covers now lie under the bar's glass.
  useEffect(refreshGlass, [filter, store, kind, query, sort])
  const [asking, setAsking] = useState<'create' | 'enter' | null>(null)
  // Opening the library again locks the hidden games: the password is asked again.
  useEffect(() => onUnlock(null), [onUnlock])
  const source = filter === 'hidden' ? (unlocked ?? []) : visible
  const stores = [...new Set(source.map((game) => game.store))]
  const kinds = [...new Set(source.flatMap((game) => game.genres))].sort((a, b) => genre(a).localeCompare(genre(b), t.locale))
  const games = source.filter(
    (game) =>
      (filter !== 'favorites' || game.favorite) &&
      (store === 'all' || game.store === store) &&
      (kind === 'all' || game.genres.includes(kind!)) &&
      game.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  // Ties, such as games never played, by name.
  games.sort((a, b) => SORTS[sort](a, b) || a.name.localeCompare(b.name, t.locale))
  const pick = async (next: Filter) => {
    if (next !== 'hidden' || unlocked) return setFilter(next)
    setAsking((await hasPassword()) ? 'enter' : 'create')
  }
  return (
    <>
      <Screen colors={colors} title={t.library}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(150px,16vw,230px),1fr))] gap-x-6 gap-y-8">
          {games.map((game, i) => (
            <button key={game.id} type="button" data-first={i === 0 || undefined} onClick={() => onOpen(game)} className="card group cursor-pointer rounded-[24px] text-start">
              <span className="block overflow-hidden rounded-[24px] bg-white/5">
                <img src={art(game, 'card')} alt="" crossOrigin="anonymous" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-focus-visible:scale-105" />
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
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-linear-to-t from-black/75 to-transparent" />
      <div className="absolute inset-x-0 bottom-7 z-20 flex flex-wrap items-end justify-center gap-3 px-5">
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
          onValueChange={setStore}
          options={[{ value: 'all', label: t.allStores }, ...stores.map((name) => ({ value: name, label: name }))]}
        />
        {kinds.length > 0 && (
          <GlassSelect
            className="w-52"
            label={<span className="sr-only">{t.genre}</span>}
            value={kind}
            onValueChange={setKind}
            options={[{ value: 'all', label: t.allGenres }, ...kinds.map((key) => ({ value: key, label: genre(key) }))]}
          />
        )}
        <GlassSelect
          className="w-72"
          label={<span className="sr-only">{t.sort}</span>}
          value={sort}
          onValueChange={(next) => setSort(next as Sort)}
          options={(Object.keys(SORTS) as Sort[]).map((key) => ({ value: key, label: t.sorts[key] }))}
        />
        <GlassInput size="lg" className="w-64" aria-label={t.searchLabel} placeholder={t.search} clearLabel={t.clear} start={<HugeiconsIcon icon={Search01Icon} className="size-5" />} value={query} onValueChange={(next) => setQuery(String(next))} />
      </div>
      <Unlock
        mode={asking}
        onClose={() => setAsking(null)}
        onUnlock={(games) => {
          onUnlock(games)
          setFilter('hidden')
        }}
      />
    </>
  )
}

/** The hidden games' password: chosen the first time, then given at each opening. */
function Unlock({ mode, onClose, onUnlock }: { mode: 'create' | 'enter' | null; onClose: () => void; onUnlock: (games: Game[]) => void }) {
  const create = mode === 'create'
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    if (create && password !== form.get('confirm')) return toast.error(t.passwordsDiffer)
    try {
      onUnlock(await unlock(password))
      onClose()
    } catch (error) {
      toast.error(message(error))
    }
  }
  return (
    <GlassDialog open={mode !== null} onOpenChange={(open) => open || onClose()}>
      <GlassDialogContent>
        <GlassDialogTitle>{create ? t.createPassword : t.enterPassword}</GlassDialogTitle>
        <GlassDialogDescription>{create ? t.createPasswordHint : t.enterPasswordHint}</GlassDialogDescription>
        <form onSubmit={submit}>
          <div className="mt-4 flex flex-col gap-3">
            <GlassInput name="password" type="password" required autoFocus aria-label={t.password} placeholder={t.password} clearable={false} className="w-full" />
            {create && <GlassInput name="confirm" type="password" required aria-label={t.confirmPassword} placeholder={t.confirmPassword} clearable={false} className="w-full" />}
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
