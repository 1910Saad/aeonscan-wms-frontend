const configuredApiUrl =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.API_BASE_URL

if (!configuredApiUrl && import.meta.env.PROD) {
  throw new Error(
    'Set VITE_API_BASE_URL or API_BASE_URL to the deployed API before building for production.',
  )
}

export const API_BASE_URL =
  configuredApiUrl || 'http://127.0.0.1:8000/api'
