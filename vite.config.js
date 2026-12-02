import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { createRequire } from 'module'
import { adminCatalogApiPlugin } from './vite-plugins/admin-catalog-api.js'

const { version } = createRequire(import.meta.url)('./package.json')

export default defineConfig({
  plugins: [react(), tailwindcss(), adminCatalogApiPlugin()],
  define: {
    __CORE_VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    watch: {
      ignored: ['**/Servidor/**', '**/prisma/**', '**/*.db', '**/*.db-journal', '**/data/**']
    },
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        titanium: path.resolve(import.meta.dirname, 'test.html'),
      },
    },
  },
})