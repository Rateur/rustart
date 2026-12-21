import { readFileSync } from 'node:fs'

import type { Plugin } from 'vite'

/**
 * `virtual:glass-shaders`: the liquid glass's GLSL, read from the library as it is when the page is built, for
 * `src/warm.ts` to compile before the glass asks for it. The app's build and the site's both use it; `src` is the
 * folder that holds `components/liquid-glass`.
 */
export function glassShaders(src: string): Plugin {
  const id = 'virtual:glass-shaders'
  const read = (file: string, names: string[]) => {
    const source = readFileSync(`${src}/components/liquid-glass/${file}`, 'utf8')
    return Object.fromEntries(names.map((name) => [name.toLowerCase(), source.match(new RegExp(`const ${name} = \`([^\`]*)\``))?.[1] ?? '']))
  }
  return {
    name: 'rustart-glass-shaders',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load(source) {
      if (source !== `\0${id}`) return
      const shaders = { engine: read('engine.ts', ['VERTEX', 'FRAGMENT', 'MIX']), controls: read('controls/glass/runtime.ts', ['VERTEX', 'FRAGMENT']) }
      // A library update that renames them only costs the head start: the glass still compiles them itself.
      if (Object.values(shaders).some((program) => Object.values(program).some((glsl) => !glsl))) this.warn('A glass shader was not found: the page will wait for it to compile.')
      return `export default ${JSON.stringify(shaders)}`
    },
  }
}
