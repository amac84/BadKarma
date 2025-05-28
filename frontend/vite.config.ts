import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    https: false // Teams requires HTTPS in production but local dev can use HTTP
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
}) 