import vaultPlugin from './vaultPlugin'
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'plugin-inspect-react-code'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [vaultPlugin(), inspectAttr(), react()],
  server: {
    port: 3000,
    proxy: {
      // Faith Through Physics Page Engine — assembled into the hub under /engine/
      '/engine': { target: 'http://127.0.0.1:8971', changeOrigin: true, rewrite: (p) => p.replace(/^\/engine/, '') },
      '/api/build': 'http://127.0.0.1:8971',
      '/preview': 'http://127.0.0.1:8971',
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
