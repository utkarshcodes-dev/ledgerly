import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base matches the GitHub Pages path: https://utkarshcodes-dev.github.io/ledgerly/
export default defineConfig({ plugins: [react()], base: '/ledgerly/' })
