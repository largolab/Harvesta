import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../data/index.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setUser(await api.getCurrentUser())
    } catch {
      setUser(null)
    } finally {
      setReady(true)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const value = {
    user,
    ready,
    refresh,
    async signIn(creds) { const u = await api.signIn(creds); setUser(u); return u },
    async signUp(data) { const u = await api.signUp(data); setUser(u); return u },
    async signOut() { await api.signOut(); setUser(null) },
    setUser,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export function homeFor(role) {
  if (role === 'farmer') return '/farmer'
  if (role === 'admin') return '/admin'
  return '/market'
}
