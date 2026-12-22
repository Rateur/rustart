import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { glassShaders, lateGlass } from './vite.glass.ts'

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), glassShaders(src), lateGlass(src)],
  resolve: { alias: { '@': src } },
  // Tauri expects the interface on this exact port. Rust's files restart the app on their own, and other checkouts of
  // the repository (coding agents' worktrees in .claude/) would reload the page whenever they build.
  server: { strictPort: true, watch: { ignored: ['**/src-tauri/**', '**/.claude/**'] } },
})
