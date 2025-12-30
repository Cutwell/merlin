import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import tailwindcss from '@tailwindcss/vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [preact(), tailwindcss()],
  server: {
    // Handle client-side routing in development
    historyApiFallback: {
      rewrites: [
        { from: /^\/debug/, to: '/index.html' },
        { from: /^\/scene/, to: '/index.html' },
      ]
    }
  }
})
