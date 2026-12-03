import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// `base: './'` makes the build portable: dist/ works from any folder or
// sub-path (GitHub Pages, Netlify, S3, a USB stick…). Routing uses the URL
// hash, so no server rewrites are required.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // The reader chunk is mostly pdf.js; it is loaded lazily, only when a reading is opened.
    chunkSizeWarningLimit: 800,
  },
})
