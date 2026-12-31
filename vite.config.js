import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { devApi } from './scripts/devApi.js'

export default defineConfig({
  plugins: [react(), devApi()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
    exclude: ['**/node_modules/**', '**/dist/**', '**/.claude/**'],
  },
})
