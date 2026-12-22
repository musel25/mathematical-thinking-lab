import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// The accounts API, for example: MATHLAB_ORIGIN=http://localhost:5173 MATHLAB_DATABASE=/tmp/lab.sqlite node server/api.mjs serve
const proxy = { '/api': `http://127.0.0.1:${process.env.MATHLAB_PORT ?? 8421}` }

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
})
