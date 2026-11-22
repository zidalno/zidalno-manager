import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // deux pages : l'app d'origine (index.html) et BrickBuddy (brick.html)
    rollupOptions: { input: { main: 'index.html', brick: 'brick.html' } },
  },
})
