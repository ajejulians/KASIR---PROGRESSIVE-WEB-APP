import { useState, type ReactNode } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Menu,
  X,
  ShoppingCart,
  LayoutDashboard,
  Package,
  LogOut,
} from "lucide-react"
import { useAuth } from "../store/AuthContext"

export type Page = "cashier" | "dashboard" | "stock"

export default function AppLayout({
  page,
  onNavigate,
  children,
}: {
  page: Page
  onNavigate: (p: Page) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const { logout, user } = useAuth()

  const pageTitle: Record<Page, string> = {
    cashier: "PWA Kasir",
    dashboard: "Dashboard",
    stock: "Stok Barang",
  }

  const items: { id: Page; label: string; icon: typeof ShoppingCart }[] = [
    { id: "cashier", label: "Kasir", icon: ShoppingCart },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "stock", label: "Stok Barang", icon: Package },
  ]

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-white px-4 py-3 shadow-sm">
        <button
          onClick={() => setOpen(true)}
          className="rounded-lg p-1.5 text-gray-600 active:bg-gray-100"
          aria-label="Buka menu"
        >
          <Menu size={22} />
        </button>
        <h1 className="text-base font-bold text-gray-800">
          {pageTitle[page]}
        </h1>
        <div className="w-8" />
      </header>

      {/* Sidebar backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-30 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <AnimatePresence>
        {open && (
          <motion.aside
            className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-white shadow-2xl"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="flex items-center justify-between px-4 py-4">
              <span className="text-sm font-semibold text-gray-500">
                {user?.username ?? "PWA Kasir"}
              </span>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-gray-400 active:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 px-3 py-2">
              {items.map((item) => {
                const active = page === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id)
                      setOpen(false)
                    }}
                    className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 active:bg-gray-100"
                    }`}
                  >
                    <item.icon size={20} />
                    {item.label}
                  </button>
                )
              })}
            </nav>

            <div className="border-t px-3 py-3">
              <button
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 active:bg-red-50"
              >
                <LogOut size={20} />
                Keluar
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <main>{children}</main>
    </div>
  )
}
