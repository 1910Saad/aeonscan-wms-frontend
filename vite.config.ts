import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const configuredApiUrl =
    process.env.VITE_API_BASE_URL ||
    process.env.API_BASE_URL ||
    env.VITE_API_BASE_URL ||
    env.API_BASE_URL
  const evaluatorApiUrl =
    process.env.VITE_API_BASE_URL || process.env.API_BASE_URL

  if (command === 'build' && mode === 'production' && !configuredApiUrl) {
    throw new Error(
      'Set VITE_API_BASE_URL or API_BASE_URL to the deployed API before building for production.',
    )
  }

  return {
    plugins: [react()],
    envPrefix: ['VITE_', 'API_'],
    ...(evaluatorApiUrl
      ? {
          define: {
            'import.meta.env.VITE_API_BASE_URL': JSON.stringify(evaluatorApiUrl),
          },
        }
      : {}),
    server: {
      host: process.env.HOST || env.HOST || '0.0.0.0',
      port: Number(process.env.PORT || env.PORT || 5173),
    },
  }
})
