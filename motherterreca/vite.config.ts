import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'motherdashboard.bhoomi.cloud',
    port: 8664,
    strictPort: true,
    // Allow this host
    allowedHosts: ['motherdashboard.bhoomi.cloud'],
  },
})
