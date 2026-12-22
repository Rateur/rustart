// What the library gets when it asks for its engine (vite.glass.ts): the same one, but none until its shaders are ready.
// With none, it draws its plain panels; asked too early, it would freeze the window compiling them.

import { getGlassEngine as engine } from '@/components/liquid-glass/engine'
import { glassReady } from '@/glass'

export * from '@/components/liquid-glass/engine'
export const getGlassEngine = () => (glassReady() ? engine() : null)
