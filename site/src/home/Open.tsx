// Open source: star it, talk, contribute, and what comes next.

import { CONTRIBUTING, DISCUSSIONS, ISSUES, REPO, useCopy } from '../copy'
import { Button, StarIcon } from '../frame'
import { rise } from './rise'

export function Open() {
  const t = useCopy()
  const o = t.open
  return (
    <section id="open" aria-labelledby="open-title" className="deferred pt-section px-(--margin)">
      <div className="grid gap-y-10 rounded-[24px] bg-step p-[clamp(24px,4vw,64px)] lg:grid-cols-12 lg:gap-x-10">
        {/* The title, and the icon whole under it: the motif once more, the size of the column's text beside it. */}
        <div className="flex flex-col gap-10 lg:col-span-6">
          <h2 id="open-title" {...rise(0)} className="text-heading max-w-[14ch]">{o.title}</h2>
          <img {...rise(1)} src="/icon.svg" alt={o.icon} width={1024} height={1024} loading="lazy" className="hidden w-[min(100%,360px)] sm:block lg:mt-auto" />
        </div>
        <div className="grid content-start gap-12 lg:col-span-5 lg:col-start-8">
          <div {...rise(1)}>
            <h3 className="display text-subtitle font-bold">{o.blocks[0].title}</h3>
            <p className="mt-3">{o.blocks[0].text}</p>
            <div className="mt-6">
              <Button href={REPO} icon={<StarIcon />}>{t.starOnGitHub}</Button>
            </div>
          </div>
          <div {...rise(2)}>
            <h3 className="display text-subtitle font-bold">{o.blocks[1].title}</h3>
            <p className="mt-3">{o.blocks[1].text}</p>
            <ul className="mt-5 flex flex-wrap gap-3">
              <li><Button href={ISSUES} size="md" quiet>{o.issues}</Button></li>
              <li><Button href={DISCUSSIONS} size="md" quiet>{o.discussions}</Button></li>
              <li><Button href={CONTRIBUTING} size="md" quiet>{o.contributing}</Button></li>
            </ul>
          </div>
          <div {...rise(3)}>
            <h3 className="display text-subtitle font-bold">{o.next}</h3>
            <ul className="mt-3 grid gap-2 text-soft">
              {o.roadmap.map((item) => (
                <li key={item} className="flex gap-3 before:mt-[.6em] before:size-2 before:shrink-0 before:rounded-[2px] before:bg-current">{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
