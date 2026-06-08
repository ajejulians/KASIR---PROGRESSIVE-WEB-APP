import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence, type PanInfo } from "framer-motion"
import type { Product, CartItem } from "../types"
import { useCartStore } from "../store/useCartStore"
import api from "../services/api"

/* ── constants ──────────────────────────────────── */
const SHEET_MIN = 72
const SHEET_MAX_VH = 85

/* ── Toast ──────────────────────────────────────── */
function ToastNotification({
  message,
  type,
  onDismiss,
}: {
  message: string
  type: "warning" | "success"
  onDismiss: () => void
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000)
    return () => clearTimeout(t)
  }, [onDismiss])

  const bg = type === "warning" ? "bg-amber-500" : "bg-green-500"

  return (
    <motion.div
      className={`fixed left-4 right-4 top-4 z-50 flex items-center justify-between rounded-xl px-4 py-3 text-white shadow-lg ${bg}`}
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -80, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
    >
      <span className="text-sm font-medium">{message}</span>
      <button onClick={onDismiss} className="ml-3 text-white/80">
        {'\u00D7'}
      </button>
    </motion.div>
  )
}

/* ── Product Card ───────────────────────────────── */
function ProductCard({
  product,
  onAdd,
}: {
  product: Product
  onAdd: (p: Product) => void
}) {
  const out = product.stok_aktual <= 0

  return (
    <motion.button
      onClick={() => !out && onAdd(product)}
      disabled={out}
      whileTap={out ? undefined : { scale: 0.95 }}
      className={`flex flex-col items-center rounded-xl border p-3 text-center ${
        out
          ? "border-gray-200 bg-gray-100 opacity-50"
          : "border-gray-200 bg-white"
      }`}
    >
      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <svg
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
          />
        </svg>
      </div>
      <p className="line-clamp-2 text-sm font-medium text-gray-800">
        {product.nama}
      </p>
      <p className="mt-1 text-sm font-bold text-blue-600">
        Rp{product.harga_jual.toLocaleString("id-ID")}
      </p>
      <p className="text-xs text-gray-400">
        {out ? "Stok habis" : `Stok: ${product.stok_aktual}`}
      </p>
    </motion.button>
  )
}

/* ── Swipeable Cart Item ────────────────────────── */
function SwipeableCartItem({
  item,
  onRemove,
  onUpdateQty,
}: {
  item: CartItem
  onRemove: (id: number) => void
  onUpdateQty: (id: number, qty: number) => void
}) {
  return (
    <div className="relative mb-2 overflow-hidden rounded-lg">
      <div className="absolute inset-y-0 right-0 flex w-20 items-center justify-center rounded-r-lg bg-red-500 text-sm font-medium text-white">
        Hapus
      </div>
      <motion.div
        className="relative z-10 flex items-center gap-3 rounded-lg bg-white px-3 py-3 shadow-sm"
        drag="x"
        dragConstraints={{ left: -80, right: 0 }}
        dragElastic={0.1}
        onDragEnd={(_e, info: PanInfo) => {
          if (info.offset.x < -60) {
            onRemove(item.product.id)
          }
        }}
        whileTap={{ cursor: "grabbing" }}
      >
        <div className="flex-1">
          <p className="font-medium text-gray-800">{item.product.nama}</p>
          <p className="text-sm text-gray-500">
            Rp{item.product.harga_jual.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-600"
          >
            {'\u2212'}
          </button>
          <span className="w-6 text-center font-medium">{item.quantity}</span>
          <button
            onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-600"
          >
            +
          </button>
        </div>
      </motion.div>
    </div>
  )
}

/* ── Cashier Page ───────────────────────────────── */
export default function Cashier() {
  const [products, setProducts] = useState<Product[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [fetchError, setFetchError] = useState("")
  const [toast, setToast] = useState<{
    message: string
    type: "warning" | "success"
  } | null>(null)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [collapsedOffset, setCollapsedOffset] = useState(0)

  const {
    cartItems,
    totalPrice,
    isProcessing,
    addToCart,
    removeFromCart,
    updateQuantity,
    checkout,
  } = useCartStore()

  /* measure sheet collapsed offset on mount & resize */
  useEffect(() => {
    const measure = () => {
      const sheetH = (window.innerHeight * SHEET_MAX_VH) / 100
      setCollapsedOffset(Math.max(sheetH - SHEET_MIN, 0))
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])

  /* fetch products */
  const loadProducts = useCallback(async () => {
    setLoadingProducts(true)
    setFetchError("")
    try {
      const { data } = await api.get<Product[]>("/products/")
      setProducts(data)
    } catch {
      setFetchError("Gagal memuat produk. Pastikan server dan database sudah siap.")
    } finally {
      setLoadingProducts(false)
    }
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const handleCheckout = useCallback(async () => {
    try {
      const result = await checkout()
      if (result.low_stock_items?.length) {
        setToast({
          message: `Stok menipis: ${result.low_stock_items.join(", ")}`,
          type: "warning",
        })
      } else {
        setToast({ message: "Transaksi berhasil!", type: "success" })
      }
      setSheetExpanded(false)
    } catch {
      setToast({
        message: "Transaksi gagal, silakan coba lagi",
        type: "warning",
      })
    }
  }, [checkout])

  const handleSheetDragEnd = useCallback(
    (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.y < -50) setSheetExpanded(true)
      else if (info.offset.y > 50) setSheetExpanded(false)
    },
    [],
  )

  return (
    <div className="pb-24">
      {/* Global toast */}
      <AnimatePresence>
        {toast && (
          <ToastNotification
            message={toast.message}
            type={toast.type}
            onDismiss={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      {/* Backdrop when sheet is expanded */}
      <AnimatePresence>
        {sheetExpanded && (
          <motion.div
            className="fixed inset-0 z-10 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheetExpanded(false)}
          />
        )}
      </AnimatePresence>

      {/* Product grid */}
      <main className="px-4 pt-4">
        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-gray-200 bg-white p-3"
              >
                <div className="mx-auto mb-2 h-12 w-12 rounded-full bg-gray-200" />
                <div className="mx-auto mb-1 h-4 w-3/4 rounded bg-gray-200" />
                <div className="mx-auto h-4 w-1/2 rounded bg-gray-200" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-sm text-gray-500">{fetchError}</p>
            <button
              onClick={loadProducts}
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white"
            >
              Coba lagi
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            Belum ada produk. Tambahkan produk melalui halaman admin Django.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} onAdd={addToCart} />
            ))}
          </div>
        )}
      </main>

      {/* Bottom Sheet — cart */}
      <motion.div
        className="fixed bottom-0 left-0 right-0 z-20"
        style={{ height: `${SHEET_MAX_VH}vh` }}
        animate={{ y: sheetExpanded ? 0 : collapsedOffset }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: collapsedOffset }}
        dragElastic={0.1}
        onDragEnd={handleSheetDragEnd}
      >
        <div className="flex h-full flex-col rounded-t-2xl bg-white shadow-2xl">
          {/* Handle bar */}
          <div
            className="flex cursor-pointer flex-col items-center py-2"
            onClick={() => setSheetExpanded((v) => !v)}
          >
            <div className="h-1.5 w-12 rounded-full bg-gray-300" />
            <div className="mt-1 flex w-full items-center justify-between px-4">
              <span className="text-sm font-semibold text-gray-600">
                Keranjang
              </span>
              {cartItems.length > 0 && (
                <span className="text-sm text-gray-500">
                  {cartItems.length} item &middot; Rp
                  {totalPrice.toLocaleString("id-ID")}
                </span>
              )}
            </div>
          </div>

          {/* Content area */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {cartItems.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
                Keranjang belanja kosong
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 pb-2">
                  <AnimatePresence>
                    {cartItems.map((item) => (
                      <motion.div
                        key={item.product.id}
                        exit={{ x: -300, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <SwipeableCartItem
                          item={item}
                          onRemove={removeFromCart}
                          onUpdateQty={updateQuantity}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Footer — total + checkout */}
                <div className="border-t px-4 py-3">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-semibold text-gray-700">Total</span>
                    <span className="text-lg font-bold text-blue-600">
                      Rp{totalPrice.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <button
                    onClick={handleCheckout}
                    disabled={isProcessing}
                    className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition active:bg-blue-700 disabled:opacity-50"
                  >
                    {isProcessing ? "Memproses\u2026" : "Bayar"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
