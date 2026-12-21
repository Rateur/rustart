// The page shown at an address that doesn't exist. Static: it ships no code.

import { copies } from './copy'
import { Button, Mark } from './frame'

const title = 'text-[clamp(40px,5vw,72px)] leading-[0.98] tracking-[-0.03em]'

/** Shown by GitHub Pages at any missing address: both languages, as the address says neither. */
export function Missing() {
  return (
    <main className="grid min-h-svh content-center gap-16 px-(--margin) py-16 md:grid-cols-2">
      <a href="/" aria-label="Rustart" className="absolute top-4 left-(--margin) rounded-lg">
        <Mark className="size-11" />
      </a>
      {(['en', 'fr'] as const).map((lang) => {
        const m = copies[lang].missing
        return (
          <section key={lang} lang={lang} aria-labelledby={`missing-${lang}`}>
            {lang === 'en' ? (
              <h1 id="missing-en" className={title}>{m.title}</h1>
            ) : (
              <h2 id="missing-fr" className={title}>{m.title}</h2>
            )}
            <p className="mt-5 text-[clamp(20px,1.7vw,24px)]">{m.text}</p>
            <div className="mt-8">
              <Button href={copies[lang].paths.home}>{m.back}</Button>
            </div>
          </section>
        )
      })}
    </main>
  )
}
