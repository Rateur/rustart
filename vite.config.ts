import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  // Tauri attend l'interface sur ce port précis, et n'a pas à surveiller ses propres fichiers.
  server: { strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
})
