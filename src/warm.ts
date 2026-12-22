// Compiles the glass's shaders before the glass asks for them. The first time on a PC they take seconds, in one piece
// that would freeze the window; compiled here, in the background, they are kept on disk and the next starts find them in
// milliseconds. The sources are read from the library at build time (vite.glass.ts).

import shaders from 'virtual:glass-shaders'

import { compile, type Program } from './compile'

const { engine, controls } = shaders
export const programs: Program[] = [
  { vertex: engine.vertex, fragment: engine.fragment },
  { vertex: controls.vertex, fragment: controls.fragment, attributes: ['aPos', 'aUv'] },
  { vertex: engine.vertex, fragment: engine.mix, attributes: ['a'] },
]

/** Resolves when every program is ready. One at a time: side by side, they only share the same threads. */
export async function warmGlass() {
  for (const program of programs) await compile(program)
}
