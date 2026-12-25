import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/word-reading-calculator/',
  plugins: [vue()],
})
