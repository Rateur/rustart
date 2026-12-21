// The glass compiles its shaders the first time it draws, in one piece that stops the page for seconds while the
// browser's shader cache is cold (5.5 s on a laptop RTX 4070 under Direct3D 11; then nothing on later visits).
// Compiled here first, in a worker (warm-worker.ts), the same sources then come straight out of the GPU's program cache
// when the glass asks for them, and creating that first WebGL context never holds up the page. The sources are read
// from the library at build time (vite.config.ts).

import shaders from 'virtual:glass-shaders'

export type Program = { vertex: string; fragment: string; attributes?: string[] }

/** Compiles the glass's programs one after the other; resolves when all are ready, so mounting the glass costs no
 * compile at all. */
export function warmGlass() {
  const { engine, controls } = shaders
  // One at a time: side by side, they would only share the same compile threads.
  const programs: Program[] = [
    { vertex: engine.vertex, fragment: engine.fragment },
    // Bound as the library binds them: the cache knows a program by its sources and its attributes.
    { vertex: controls.vertex, fragment: controls.fragment, attributes: ['aPos', 'aUv'] },
    { vertex: engine.vertex, fragment: engine.mix, attributes: ['a'] },
  ]
  return new Promise<void>((resolve) => {
    const worker = new Worker(new URL('./warm-worker.ts', import.meta.url), { type: 'module' })
    // Without a worker's WebGL, or on any error, the glass compiles as it mounts: slower, never broken.
    worker.onerror = () => resolve()
    worker.onmessage = () => {
      worker.terminate()
      resolve()
    }
    worker.postMessage(programs)
  })
}
