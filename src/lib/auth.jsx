import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)

  const loadProfile = useCallback(async (u) => {
    setUser(u)
    setProfile(u ? await api.getProfile(u.id) : null)
  }, [])

  useEffect(() => {
    api.getUser().then(loadProfile).finally(() => setReady(true))
    return api.onAuthChange((u) => loadProfile(u))
  }, [loadProfile])

  const refresh = useCallback(() => loadProfile(user), [loadProfile, user])

  return <AuthCtx.Provider value={{ user, profile, ready, refresh }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
