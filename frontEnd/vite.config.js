import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  },
  define: {
    global: 'globalThis'
  },
  optimizeDeps: {
    include: ['simple-peer']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          socket: ['socket.io-client', 'simple-peer']
        }
      }
    }
  }
})