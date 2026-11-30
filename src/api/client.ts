import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { API_BASE_URL } from '../config'
import type { ApiErrorResponse } from '../types/api'

const ACCESS_TOKEN_KEY = 'aeonscan.access'
const REFRESH_TOKEN_KEY = 'aeonscan.refresh'
const apiBaseUrl = API_BASE_URL.replace(/\/+$/, '')

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean
  }
}

export const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
})

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function saveTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, access)
  localStorage.setItem(REFRESH_TOKEN_KEY, refresh)
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshRequest: Promise<string> | null = null

function refreshAccessToken() {
  if (!refreshRequest) {
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!refresh) {
      clearTokens()
      window.dispatchEvent(new Event('aeonscan:auth-expired'))
      return Promise.reject(new Error('Your session has expired. Please sign in again.'))
    }

    refreshRequest = axios
      .post<{ access: string; refresh?: string }>(
        `${apiBaseUrl}/auth/refresh/`,
        { refresh },
      )
      .then(({ data }) => {
        saveTokens(data.access, data.refresh || refresh)
        return data.access
      })
      .catch((error: unknown) => {
        clearTokens()
        window.dispatchEvent(new Event('aeonscan:auth-expired'))
        throw error
      })
      .finally(() => {
        refreshRequest = null
      })
  }
  return refreshRequest
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config
    const requestUrl = originalRequest?.url || ''
    const isAuthRequest =
      requestUrl.includes('/auth/login/') || requestUrl.includes('/auth/refresh/')

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true
    try {
      const access = await refreshAccessToken()
      originalRequest.headers.Authorization = `Bearer ${access}`
      return api(originalRequest)
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
  },
)

export function getApiErrorMessage(error: unknown) {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return error instanceof Error ? error.message : 'Something went wrong.'
  }

  const data = error.response?.data
  if (!data) {
    return 'Unable to reach the warehouse service. Check the API connection and try again.'
  }

  if (typeof data.detail === 'string') {
    return data.detail
  }

  const messages = Object.entries(data)
    .flatMap(([field, value]) => {
      const values = Array.isArray(value) ? value : [value]
      return values
        .filter((message): message is string => typeof message === 'string')
        .map((message) =>
          field === 'non_field_errors' ? message : `${field.replaceAll('_', ' ')}: ${message}`,
        )
    })
  return messages.join(' ') || 'The request could not be completed.'
}
