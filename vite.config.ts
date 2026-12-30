import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [viteSingleFile()],
  base: './',
  build: { target: 'es2022', sourcemap: false },
  server: { host: '127.0.0.1', open: false },
})
