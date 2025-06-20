import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    include: ['src/**/*.{test,spec}.{js,ts,jsx,tsx}'],
    exclude: ['node_modules', 'mermaid-source'],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
})