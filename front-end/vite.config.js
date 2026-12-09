import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // While developing, send every /api request to the back end on port 3000
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  // Settings for our front-end tests (npm test)
  test: {
    // Pretend to be a web browser, so React can draw our screens
    environment: 'jsdom',
    // Clear the pretend screen after every test
    globals: true,
  },
})
