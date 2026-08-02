import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 发布在 https://da1v4d.github.io/family-menu/，base 必须与仓库名一致
export default defineConfig({
  plugins: [react()],
  base: '/family-menu/',
})
