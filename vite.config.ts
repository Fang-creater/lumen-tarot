import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5273,
    host: '127.0.0.1',
    // 开发模式下把 AI 代理请求转给 node server.mjs（需同时运行 npm start）
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  preview: { port: 5274 },
  base: './',
})
