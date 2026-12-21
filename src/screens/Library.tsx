import { CloudDownloadIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useState, type FormEvent } from 'react'

import { art, hasPassword, unlock, type Game } from '@/backend'
import { Tabs } from '@/components/Tabs'
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { toast } from '@/components/liquid-glass/glass-toast'
import { genre, message, t } from '@/i18n'

type Filter = 'all' | 'favorites' | 'hidden'

type LibraryProps = { current: Game; games: Game[]; unlocked: Game[] | null; onUnlock: (games: Game[] | null) => void; onOpen: (game: Game) => void }

export function Library({ current, games: visible, unlocked, onUnlock, onOpen }: LibraryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [store, setStore] = useState<string | null>('all')
  const [kind, setKind] = useState<string | null>('all')
  const [query, setQuery] = useState('')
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
  const pick = async (next: Filter) => {
    if (next !== 'hidden' || unlocked) return setFilter(next)
    setAsking((await hasPassword()) ? 'enter' : 'create')
  }
  return (
    <>
      <main className="absolute inset-0 overflow-y-auto px-[clamp(20px,5vw,80px)] pt-28 pb-36 [scrollbar-width:none]" style={{ background: `linear-gradient(${current.c2}, ${current.deep} 70%)` }}>
        <h1 className="mb-7 text-[44px] leading-tight font-bold tracking-[-0.03em]">{t.library}</h1>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(clamp(150px,16vw,230px),1fr))] gap-x-6 gap-y-8">
          {games.map((game, i) => (
            <button key={game.id} type="button" data-first={i === 0 || undefined} onClick={() => onOpen(game)} className="card group cursor-pointer rounded-[24px] text-start">
              <span className="block overflow-hidden rounded-[24px]">
                <img src={art(game, 'card')} alt="" className="aspect-[3/4] w-full object-cover transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-105 group-focus-visible:scale-105" />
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
      </main>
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
            <GlassInput name="password" type="password" required autoFocus aria-label={t.password} placeholder={t.password} clearable={false} />
            {create && <GlassInput name="confirm" type="password" required aria-label={t.confirmPassword} placeholder={t.confirmPassword} clearable={false} />}
          </div>
          <GlassDialogFooter>
            <GlassDialogClose>{t.cancel}</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid">
              {create ? t.save : t.open}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}
