import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 发布在 https://da1v4d.github.io/family-menu/
export default defineConfig({
  plugins: [react()],
  base: '/family-menu/',
})
