import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Fixed port: browser storage is per origin, so a different port would show an empty bookshelf.
  server: { port: 5178, strictPort: true },
  preview: { port: 5178, strictPort: true },
})
