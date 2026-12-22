// The site's side of src/warm.ts: the glass's shaders compile in a worker (warm-worker.ts), so not even creating the
// first WebGL context holds up the page. They then come out of the browser's cache when the glass asks for them.

import { programs } from '@/warm'

/** Resolves to true when every program is ready, so mounting the glass costs no compile at all; to false where none can
 * be prepared aside: compiled as it mounts, the glass would freeze the page for seconds. */
export const warmGlass = () =>
  new Promise<boolean>((resolve) => {
    const worker = new Worker(new URL('./warm-worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = () => resolve(false)
    worker.onmessage = ({ data: ready }: MessageEvent<boolean>) => {
      worker.terminate()
      resolve(ready)
    }
    worker.postMessage(programs)
  })
