import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, clearTokens, getAccessToken, saveTokens } from '../api/client'
import type { AuthUser, TokenPair } from '../types/api'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken)
  const [isLoading, setIsLoading] = useState(Boolean(getAccessToken()))

  const logout = useCallback(() => {
    clearTokens()
    setAccessToken(null)
    setUser(null)
    setIsLoading(false)
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<TokenPair>('/auth/login/', {
      username,
      password,
    })
    saveTokens(data.access, data.refresh)
    setUser(data.user)
    setIsLoading(true)
    setAccessToken(data.access)
    return data.user
  }, [])

  useEffect(() => {
    const onExpired = () => logout()
    window.addEventListener('aeonscan:auth-expired', onExpired)
    return () => window.removeEventListener('aeonscan:auth-expired', onExpired)
  }, [logout])

  useEffect(() => {
    let active = true
    if (!accessToken) {
      return () => {
        active = false
      }
    }

    api
      .get<AuthUser>('/auth/me/')
      .then(({ data }) => {
        if (active) setUser(data)
      })
      .catch(() => {
        if (active) {
          clearTokens()
          setAccessToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [accessToken])

  const value = useMemo(
    () => ({ user, isLoading, login, logout }),
    [user, isLoading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
