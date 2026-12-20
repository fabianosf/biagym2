/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const hmrHost = env.VITE_HMR_HOST?.trim()

  return {
    plugins: [react()],
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      host: true,
      port: 3000,
      strictPort: true,
      allowedHosts: env.VITE_ALLOWED_HOSTS?.split(",").filter(Boolean) || [],
      ...(hmrHost
        ? {
            hmr: {
              host: hmrHost,
              port: 3000,
              clientPort: 3000,
            },
          }
        : {}),
      proxy: {
        '/media': { target: env.VITE_API_PROXY_TARGET || env.VITE_API_ORIGIN || 'http://localhost:8000', changeOrigin: true },
        '/api': {
          target: env.VITE_API_PROXY_TARGET || env.VITE_API_ORIGIN || 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    build: { rollupOptions: { output: { manualChunks: { react: ['react','react-dom','react-router-dom'], charts: ['recharts'] } } } },
    preview: {
      host: true,
      port: 3010,
      strictPort: true,
      allowedHosts: env.VITE_ALLOWED_HOSTS?.split(",").filter(Boolean) || [],
    },
  }
})
