// The last band: the download once more, then the other ways to get Rustart.

import { RELEASES, REPO, useCopy } from '../copy'
import { Button, DownloadButton } from '../frame'
import { rise } from './rise'

export function Get() {
  const { ways: g, paths: { docs } } = useCopy()
  return (
    <section id="download" aria-labelledby="download-title" className="deferred mt-section bg-cream text-ink">
      {/* The button is the hero's own (frame.tsx). */}
      <div className="px-(--margin) pt-[clamp(56px,7vw,112px)]">
        <h2 id="download-title" className="text-heading">{g.title}</h2>
        <p className="mt-4 max-w-[46ch]">{g.sentence}</p>
        <div className="mt-7">
          <DownloadButton dark heading="h3" />
        </div>
      </div>
      <div className="px-(--margin) pt-[clamp(48px,6vw,96px)] pb-[clamp(64px,8vw,128px)]">
        <h3 {...rise(0)} className="display text-subtitle font-bold">{g.others}</h3>
        <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-3 [&>*]:min-w-0">
          <div {...rise(1)}>
            <h4>{g.releases.title}</h4>
            <p className="mt-2">{g.releases.text}</p>
            <div className="mt-4">
              <Button href={RELEASES} size="md" dark>{g.releases.link}</Button>
            </div>
          </div>
          <div {...rise(2)}>
            <h4>{g.source.title}</h4>
            <p className="mt-2">{g.source.text}</p>
            <pre className="mt-3 overflow-x-auto rounded-[14px] bg-ink px-3.5 py-3 text-[12px] sm:px-4 sm:text-[14px] leading-[1.7] text-cream"><code>{`git clone ${REPO}\ncd rustart\nnpm install\nnpm run tauri build`}</code></pre>
          </div>
          <div {...rise(3)}>
            <h4>{g.unsigned.title}</h4>
            <p className="mt-2">{g.unsigned.text}</p>
            <a href={`${docs}getting-started/`} className="link mt-3 inline-block font-semibold">{g.unsigned.link}</a>
          </div>
        </div>
      </div>
    </section>
  )
}
