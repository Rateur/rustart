import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import changelogEn from '../../CHANGELOG.md?raw'
import changelogFr from '../../docs/readme/CHANGELOG.fr.md?raw'
import { autostart, changePassword, fromStore, hasPassword, openLink, setAutostart, setAutoUpdate, setGlass, setLanguage, settings, storage, updateCheck, updateInstall, version, type Drive, type Palette } from '@/backend'
import { GlassButton } from '@/components/liquid-glass'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { toast } from '@/components/liquid-glass/glass-toast'
import { PasswordField, passwordsDiffer } from '@/components/PasswordField'
import { Screen } from '@/components/Screen'
import { Toggle } from '@/components/Toggle'
import { language, size, t } from '@/i18n'
import { report } from '@/notify'

/** Rustart's settings: what it does on its own, how it looks, and what it is. */
export function Settings({ colors }: { colors: Palette }) {
  return (
    <Screen colors={colors} title={t.settings} narrow>
      <div className="flex flex-col gap-6">
        <General />
        <Password />
        <Storage />
        <Updates />
        <About />
      </div>
    </Screen>
  )
}

// A plain panel, not glass: behind it there is only the page's gradient, nothing for glass to bend, and a tall glass
// would be drawn again on every frame of a scroll.
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[28px] border border-white/15 bg-black/25 p-6">
      <h2 className="mb-4 text-[22px] font-semibold tracking-[-0.015em]">{title}</h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-6">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-medium">{label}</p>
        {hint && <p className="mt-0.5 text-[14px] text-white/70">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

/** An on/off setting saved as it flips: the switch moves at once and goes back if saving fails. The third value sets
 * it without saving, for a state read from Windows. */
function useToggle(initial: boolean, save: (on: boolean) => Promise<unknown>) {
  const [on, setOn] = useState(initial)
  const toggle = (next: boolean) => {
    setOn(next)
    save(next).catch((error) => {
      setOn(!next)
      report(error)
    })
  }
  return [on, toggle, setOn] as const
}

/** A setting that takes effect once the page is drawn again: saved, then reloaded. */
const saveAndReload = (save: Promise<unknown>) =>
  save.then(() => location.reload()).catch(report)

function General() {
  const [startup, toggleStartup, setStartup] = useToggle(false, setAutostart)
  useEffect(() => void autostart().then(setStartup), [])
  return (
    <Section title={t.general}>
      <Row label={t.language} hint={t.languageHint}>
        <GlassSelect
          className="w-52"
          label={<span className="sr-only">{t.language}</span>}
          value={settings.language ?? 'system'}
          onValueChange={(value) => saveAndReload(setLanguage(value === 'system' ? null : (value as 'fr' | 'en')))}
          options={[{ value: 'system', label: t.languageSystem }, { value: 'fr', label: 'Français' }, { value: 'en', label: 'English' }]}
        />
      </Row>
      <Row label={t.startWithWindows} hint={t.startWithWindowsHint}>
        <Toggle label={t.startWithWindows} checked={startup} onChange={toggleStartup} />
      </Row>
      <Row label={t.glassSetting} hint={t.glassHint}>
        <Toggle label={t.glassSetting} checked={settings.glass} onChange={(on) => saveAndReload(setGlass(on))} />
      </Row>
    </Section>
  )
}

function Password() {
  const [has, setHas] = useState(true)
  useEffect(() => void hasPassword().then(setHas), [])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    if (passwordsDiffer(fields, 'next')) return
    try {
      await changePassword(String(fields.get('current') ?? ''), String(fields.get('next')))
      form.reset()
      setHas(true)
      toast.success(t.passwordChanged)
    } catch (error) {
      report(error)
    }
  }
  return (
    <Section title={t.passwordSection}>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        {has && <PasswordField name="current" label={t.currentPassword} className="w-60" />}
        <PasswordField name="next" label={t.newPassword} className="w-60" />
        <PasswordField name="confirm" label={t.confirmPassword} className="w-60" />
        <GlassButton type="submit" size="md">
          {t.changePassword}
        </GlassButton>
      </form>
    </Section>
  )
}

// The drives as last read: opening the settings again shows them at once, then brings them up to date.
let lastDrives: Drive[] = []

function Storage() {
  const [drives, setDrives] = useState(lastDrives)
  useEffect(
    () =>
      void storage().then((read) => {
        lastDrives = read
        setDrives(read)
      }),
    [],
  )
  return (
    <Section title={t.storage}>
      {drives.map((drive) => (
        <div key={drive.letter}>
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[17px] font-medium">
              {drive.letter} {drive.label && <span className="text-white/70">{drive.label}</span>}
            </p>
            <p className="text-[14px] text-white/75 tabular-nums">{t.freeOf(size(drive.free), size(drive.total))}</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="presentation">
            <div className="h-full rounded-full bg-white/85" style={{ width: `${((drive.total - drive.free) / drive.total) * 100}%` }} />
          </div>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-6 gap-y-1 text-[14px]">
            {drive.games.length === 0 && <li className="text-white/60">{t.noGamesOnDrive}</li>}
            {drive.games.map((game) => (
              <li key={game.id} className="flex justify-between gap-3">
                <span className="truncate">{game.name}</span>
                <span className="shrink-0 text-white/70 tabular-nums">{game.size ? size(game.size) : t.unknownSize}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Section>
  )
}

/** The changelog's versions, as headings and their lines. */
function versions(markdown: string) {
  return markdown
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [heading, ...lines] = block.split('\n')
      return { heading: heading.replace(/\[|\]/g, ''), lines: lines.filter((line) => line.startsWith('- ')).map((line) => line.slice(2)) }
    })
}

function Updates() {
  const [current, setCurrent] = useState('')
  const [auto, toggleAuto] = useToggle(settings.autoUpdate, setAutoUpdate)
  // The newer version found by "Check": the same button then installs it.
  const [found, setFound] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Unknown at first: neither the switch nor the button shows before Rust says who updates this Rustart.
  const [store, setStore] = useState<boolean>()
  useEffect(() => {
    void version().then(setCurrent)
    void fromStore().then(setStore)
  }, [])
  const check = async () => {
    setBusy(true)
    try {
      const newer = await updateCheck()
      setFound(newer)
      if (!newer) toast.success(t.upToDate)
    } catch {
      toast.error(t.checkFailed)
    } finally {
      setBusy(false)
    }
  }
  const install = async () => {
    setBusy(true)
    // On success Rustart closes and its installer starts it again: only a failure comes back here.
    await updateInstall().catch(report)
    setBusy(false)
  }
  return (
    <Section title={t.updates}>
      {store === false && (
        <Row label={t.autoUpdate} hint={t.autoUpdateHint}>
          <Toggle label={t.autoUpdate} checked={auto} onChange={toggleAuto} />
        </Row>
      )}
      <Row label={t.version(current)} hint={store ? t.storeUpdates : undefined}>
        {/* Not disabled while busy: it would lose the focus, and a controller its place. */}
        {store === false && (
          <GlassButton size="md" onClick={busy ? undefined : found ? install : check}>
            {found ? t.installVersion(found) : busy ? t.checking : t.checkNow}
          </GlassButton>
        )}
      </Row>
      <div>
        <h3 className="mb-2 text-[17px] font-semibold">{t.changelog}</h3>
        {versions(language === 'fr' ? changelogFr : changelogEn).map(({ heading, lines }) => (
          <div key={heading} className="mb-3">
            <p className="text-[14px] font-medium text-white/80">{heading}</p>
            <ul className="mt-1 list-disc pl-5 text-[14px] leading-relaxed text-white/85">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

function About() {
  const links: ['site' | 'code' | 'releases', string][] = [
    ['site', t.site],
    ['code', t.code],
    ['releases', t.releases],
  ]
  return (
    <Section title={t.about}>
      <p className="text-[15px] text-white/85">{t.license}</p>
      <div className="flex flex-wrap gap-3">
        {links.map(([which, label]) => (
          <GlassButton key={which} size="md" onClick={() => openLink(which).catch(report)}>
            {label}
          </GlassButton>
        ))}
      </div>
    </Section>
  )
}
