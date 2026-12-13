import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { User } from '../types'
import { api } from '../lib/api'

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('inline_token')))

  useEffect(() => {
    if (!sessionStorage.getItem('inline_token')) {
      return
    }

    api.me()
      .then(setUser)
      .catch(() => {
        sessionStorage.removeItem('inline_token')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function login(email: string, password: string) {
    const result = await api.login(email, password)

    sessionStorage.setItem(
      'inline_token',
      result.access_token,
    )

    try {
      const profile = await api.me()
      setUser(profile)
    } catch (error) {
      sessionStorage.removeItem('inline_token')
      setUser(null)
      throw error
    }
  }

  function logout() {
    sessionStorage.removeItem('inline_token')
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider',
    )
  }

  return context
}

