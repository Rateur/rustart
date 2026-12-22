import { readFileSync } from 'node:fs'

import { normalizePath, type Plugin } from 'vite'

import { lighter } from './vite.glass-program.ts'

/** The library's GLSL constants of these names, as written in one of its files. */
function read(src: string, file: string, names: string[]): Record<string, string> {
  const source = readFileSync(`${src}/components/liquid-glass/${file}`, 'utf8')
  return Object.fromEntries(names.map((name) => [name.toLowerCase(), source.match(new RegExp(`const ${name} = \`([^\`]*)\``))?.[1] ?? '']))
}

/** The glass's main program, as the library wrote it and in its lighter version, if that one still fits. */
export function glassFragment(src: string) {
  const { fragment: written } = read(src, 'engine.ts', ['FRAGMENT'])
  return { written, light: lighter(written) }
}

/**
 * `virtual:glass-shaders`: the liquid glass's GLSL, read from the library when the page is built, for `src/warm.ts` to
 * compile before the glass asks for it. Both get the main program in its lighter version. The app's build and the site's
 * both use it; `src` is the folder that holds `components/liquid-glass`.
 */
export function glassShaders(src: string): Plugin {
  const id = 'virtual:glass-shaders'
  const { written, light } = glassFragment(src)
  return {
    name: 'rustart-glass-shaders',
    enforce: 'pre',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    transform(code, file) {
      if (!file.endsWith('/components/liquid-glass/engine.ts')) return
      if (light) return { code: code.replace(written, () => light), map: null }
      this.warn('The library changed: its glass is built as it is, slower to prepare (vite.glass-program.ts).')
    },
    load(source) {
      if (source !== `\0${id}`) return
      const shaders = { engine: read(src, 'engine.ts', ['VERTEX', 'FRAGMENT', 'MIX']), controls: read(src, 'controls/glass/runtime.ts', ['VERTEX', 'FRAGMENT']) }
      shaders.engine.fragment = light ?? written
      // A library update that renames them only costs the head start: the glass still compiles them itself.
      if (Object.values(shaders).some((program) => Object.values(program).some((glsl) => !glsl))) this.warn('A glass shader was not found: the page will wait for it to compile.')
      return `export default ${JSON.stringify(shaders)}`
    },
  }
}

/** Gives the library `src/glass-engine.ts` where it asks for its own engine, so the glass can wait for its shaders. */
export function lateGlass(src: string): Plugin {
  return {
    name: 'rustart-late-glass',
    enforce: 'pre',
    resolveId: (source, importer = '') => (source === './engine' && normalizePath(importer).includes('/components/liquid-glass/') ? normalizePath(`${src}/glass-engine.ts`) : null),
  }
}
