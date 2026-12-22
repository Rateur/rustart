// Everything else the launcher does, in groups: a line pointed at reads its detail at the side.

import { useState } from 'react'

import { useCopy } from '../copy'
import { rise } from './rise'

export function Rest() {
  const r = useCopy().rest
  const first = r.groups[0].items[0]
  const [picked, setActive] = useState<typeof first>()
  const active = picked ?? first
  const entrance = picked ? 'step-in' : ''
  return (
    <section aria-labelledby="rest-title" className="deferred mt-section bg-step px-(--margin) py-[clamp(64px,8vw,120px)]">
      <h2 id="rest-title" {...rise(0)} className="text-heading">{r.title}</h2>
      <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-10">
        {r.groups.map((group, i) => (
          <div key={group.name} {...rise(i + 1)} className="lg:col-span-3">
            <h3 className="mb-3 text-small font-semibold text-soft">{group.name}</h3>
            <ul className="display text-subtitle font-semibold text-soft">
              {group.items.map((item) => (
                <li key={item[0]}>
                  {/* Pointing or focusing a line reads its detail in the column at the right. */}
                  <button
                    type="button"
                    onPointerEnter={() => setActive(item)}
                    onFocus={() => setActive(item)}
                    onClick={() => setActive(item)}
                    className={`cursor-default py-1.5 text-start text-balance transition-colors duration-200 hover:text-cream ${item === active ? 'text-cream' : ''}`}
                  >
                    {item[0]}
                    <span className="sr-only">. {item[1]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 lg:hidden">{group.sum}</p>
          </div>
        ))}
        <div aria-hidden className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-[12vh]">
            <p key={active[0]} className={`${entrance} display text-subtitle font-semibold`}>{active[0]}</p>
            <p key={active[1]} className={`${entrance} mt-2`}>{active[1]}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
