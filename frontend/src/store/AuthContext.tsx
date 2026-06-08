import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import api from "../services/api"

interface User {
  authenticated: boolean
  username: string | null
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const checkAuth = useCallback(async () => {
    try {
      const { data } = await api.get<User>("/auth/me/")
      setUser(data)
    } catch {
      setUser(null)
    }
  }, [])

  useEffect(() => {
    checkAuth().finally(() => setLoading(false))
  }, [checkAuth])

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<{ success: boolean; username: string | null }>(
      "/auth/login/",
      { username, password },
    )
    if (!data.success) {
      throw new Error("Username atau password salah")
    }
    setUser({ authenticated: true, username: data.username })
  }, [])

  const logout = useCallback(async () => {
    await api.post("/auth/logout/")
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider")
  return ctx
}
