// What Rustart reads, sends and keeps, in a few facts.

import { useCopy } from '../copy'
import { rise } from './rise'

export function Privacy() {
  const p = useCopy().privacy
  return (
    <section id="privacy" aria-labelledby="privacy-title" className="deferred pt-section px-(--margin)">
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
        <h2 id="privacy-title" {...rise(0)} className="text-heading lg:col-span-4">{p.title}</h2>
        <p {...rise(1)} className="text-lead lg:col-span-8">{p.text}</p>
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8 lg:col-start-5">
          {p.facts.map(([label, value], i) => (
            <div key={label} {...rise(i)}>
              <dt className="text-small text-soft">{label}</dt>
              <dd className="display m-0 mt-1 text-subtitle font-semibold text-balance">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
