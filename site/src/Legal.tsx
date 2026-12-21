// The legal notice, and the page shown at an address that doesn't exist. Static: they ship no code.

import { copies, useCopy } from './copy'
import { Button, Footer, Header, Mark } from './frame'

const GITHUB_PRIVACY = 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement'

export function Legal({ alternate }: { alternate: string }) {
  const t = useCopy()
  const l = t.legal
  return (
    <>
      <Header where={{ alternate }} />
      <main id="main" className="px-(--margin) pt-[clamp(32px,5vw,80px)] pb-[clamp(64px,8vw,120px)]">
        <h1 className="text-[clamp(40px,5vw,72px)] leading-[0.98] font-bold tracking-[-0.04em]">{l.title}</h1>
        <div className="mt-[clamp(40px,5vw,72px)] grid gap-[clamp(40px,4vw,56px)]">
          {l.sections.map((section, i) => (
            <section key={section.title} aria-labelledby={`legal-${i}`} className="grid gap-x-10 gap-y-3 lg:grid-cols-12">
              <h2 id={`legal-${i}`} className="display text-[24px] leading-[1.15] font-bold tracking-[-0.02em] lg:col-span-4">{section.title}</h2>
              <div className="grid max-w-[62ch] gap-3 lg:col-span-7 lg:col-start-6">
                {section.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </div>
            </section>
          ))}
        </div>
        <p className="mt-12 lg:ml-[calc(5/12*100%)]">
          <a href={GITHUB_PRIVACY} className="link">{l.privacyStatement}</a> · <a href={t.paths.home} className="link">{l.back}</a>
        </p>
      </main>
      <Footer />
    </>
  )
}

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
              <h1 id="missing-en" className="text-[clamp(40px,5vw,72px)] leading-[0.98] font-bold tracking-[-0.04em]">{m.title}</h1>
            ) : (
              <h2 id="missing-fr" className="text-[clamp(40px,5vw,72px)] leading-[0.98] font-bold tracking-[-0.04em]">{m.title}</h2>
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
