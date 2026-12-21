// The docs' header, taken over once the page has been quiet a while (docs-live.ts): drawn when the site was built
// (DocsPage.tsx), it comes alive here and its controls turn to glass, as on the home page (main.tsx).

import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'

import { copies, CopyContext } from './copy'
import { Header } from './frame'
import { GlassOn, loadGlass, useGlassOn } from './glass'
import { warmGlass } from './warm'

function LiveHeader({ alternate }: { alternate: string }) {
  return (
    <GlassOn value={useGlassOn()}>
      <Header where={{ current: 'docs', alternate }} />
    </GlassOn>
  )
}

/** `root` holds the header as it was drawn, and the other language's address in `data-header`. */
export function wake(root: HTMLElement) {
  const t = copies[document.documentElement.lang === 'fr' ? 'fr' : 'en']
  hydrateRoot(
    root,
    <StrictMode>
      <CopyContext value={t}>
        <LiveHeader alternate={root.dataset.header!} />
      </CopyContext>
    </StrictMode>,
  )
  loadGlass(warmGlass())
}
