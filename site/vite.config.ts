import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// The launcher's own code, read in place: the site draws with the app's glass and components.
const app = fileURLToPath(new URL('../src', import.meta.url))

// What differs between the English page (/) and the French one (/fr/): one template, two pages.
const pages = {
  en: {
    lang: 'en',
    url: 'https://rustart.rateur.fr/',
    locale: 'en_GB',
    title: 'Rustart: all your games, in one window',
    description: 'A free, open-source fullscreen launcher for Windows. It reads your Steam, Epic Games, GOG Galaxy, Xbox and Modrinth games from their own files, with no account.',
    logo: 'The Rustart logo: three panes of glass, the front one carrying a play triangle.',
    noscript: 'Rustart is a free, open-source fullscreen game launcher for Windows 10 and 11.',
    download: 'Download it',
  },
  fr: {
    lang: 'fr',
    url: 'https://rustart.rateur.fr/fr/',
    locale: 'fr_FR',
    title: 'Rustart : tous tes jeux, une seule fenêtre',
    description: 'Un launcher plein écran pour Windows, gratuit et open source. Il lit tes jeux Steam, Epic Games, GOG Galaxy, Xbox et Modrinth dans leurs propres fichiers, sans compte.',
    logo: 'Le logo de Rustart : trois vitres, celle de devant avec un triangle de lecture.',
    noscript: 'Rustart est un launcher de jeux plein écran pour Windows 10 et 11, gratuit et open source.',
    download: 'Le télécharger',
  },
}
type Lang = keyof typeof pages
const fill = (html: string, lang: Lang) => html.replace(/\{\{(\w+)\}\}/g, (all, key: keyof (typeof pages)[Lang]) => pages[lang][key] ?? all)

function bilingual(): Plugin {
  return {
    name: 'rustart-bilingual',
    // In dev, /fr/ falls back to index.html: fill it for the address asked.
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => (ctx.server ? fill(html, ctx.originalUrl?.startsWith('/fr') ? 'fr' : 'en') : html) },
    // In the build, the finished page becomes index.html and fr/index.html.
    writeBundle({ dir = 'dist' }) {
      const html = readFileSync(`${dir}/index.html`, 'utf8')
      writeFileSync(`${dir}/index.html`, fill(html, 'en'))
      mkdirSync(`${dir}/fr`, { recursive: true })
      writeFileSync(`${dir}/fr/index.html`, fill(html, 'fr'))
    },
  }
}

/** The glass's GLSL, read from the library as it is, for src/warm.ts to compile ahead of it. */
function glassShaders(): Plugin {
  const id = 'virtual:glass-shaders'
  const read = (file: string, names: string[]) => {
    const source = readFileSync(`${app}/components/liquid-glass/${file}`, 'utf8')
    return Object.fromEntries(names.map((name) => [name.toLowerCase(), source.match(new RegExp(`const ${name} = \`([^\`]*)\``))?.[1] ?? '']))
  }
  return {
    name: 'rustart-glass-shaders',
    resolveId: (source) => (source === id ? `\0${id}` : null),
    load(source) {
      if (source !== `\0${id}`) return
      const shaders = { engine: read('engine.ts', ['VERTEX', 'FRAGMENT', 'MIX']), controls: read('controls/glass/runtime.ts', ['VERTEX', 'FRAGMENT']) }
      if (Object.values(shaders).some((program) => Object.values(program).some((glsl) => !glsl))) this.warn('A glass shader was not found: the page will wait for it to compile.')
      return `export default ${JSON.stringify(shaders)}`
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), bilingual(), glassShaders()],
  resolve: {
    alias: { '@': app },
    // The app's files sit outside this folder: their imports must find this folder's copies, not a second React.
    dedupe: ['react', 'react-dom', '@ui-sdk/core', '@ui-sdk/react'],
  },
  server: { fs: { allow: ['..'] } },
  // One script on purpose: React, UI SDK and the glass engine are all needed on the first screen.
  build: { chunkSizeWarningLimit: 600 },
})
