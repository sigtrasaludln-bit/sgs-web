import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, todo lo que empieza con /api se reenvía al backend Spring Boot (puerto 8080).
// Así el navegador ve un solo origen y no hace falta configurar CORS.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // El worker del visor de PDF viene como .mjs: se publica como .js, que el despliegue de Railway sirve sin problemas.
        assetFileNames: (info) =>
          (info.names ?? []).some((n) => n.endsWith('.mjs')) ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: false },
    },
  },
})
