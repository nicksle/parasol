import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // relative asset paths, so dist/index.html also works when opened
  // straight off the filesystem — not just from a server
  base: './',
  server: { open: true },
})
