import { useState } from "react"
import { AuthProvider, useAuth } from "./store/AuthContext"
import AppLayout from "./layouts/AppLayout"
import type { Page } from "./layouts/AppLayout"
import Cashier from "./pages/Cashier"
import Dashboard from "./pages/Dashboard"
import StockPage from "./pages/StockPage"
import Login from "./pages/Login"

function AppShell() {
  const { user, loading } = useAuth()
  const [page, setPage] = useState<Page>("cashier")

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (!user?.authenticated) return <Login />

  return (
    <AppLayout page={page} onNavigate={setPage}>
      {page === "cashier" ? (
        <Cashier />
      ) : page === "dashboard" ? (
        <Dashboard />
      ) : (
        <StockPage />
      )}
    </AppLayout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}
