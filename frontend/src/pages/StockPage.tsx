import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Package, Plus, Minus, AlertTriangle, X } from "lucide-react"
import type { Product } from "../types"
import api from "../services/api"

const rp = (n: number) => `Rp${n.toLocaleString("id-ID")}`

/* ── Add Stock Modal ────────────────────────────── */
function AddStockModal({
  product,
  onClose,
  onDone,
}: {
  product: Product
  onClose: () => void
  onDone: () => void
}) {
  const [qty, setQty] = useState(1)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (qty < 1) return
    setSaving(true)
    try {
      await api.post(`/products/${product.id}/add-stock/`, { jumlah: qty })
      onDone()
      onClose()
    } catch {
      // silent
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full rounded-t-2xl bg-white p-5 sm:max-w-sm sm:rounded-2xl"
        initial={{ y: 200 }}
        animate={{ y: 0 }}
        exit={{ y: 200 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800">Tambah Stok</h3>
          <button onClick={onClose} className="text-gray-400">
            <X size={20} />
          </button>
        </div>

        <p className="mb-1 text-sm text-gray-600">{product.nama}</p>
        <p className="mb-4 text-xs text-gray-400">
          Stok saat ini: <span className="font-medium">{product.stok_aktual}</span>
        </p>

        <div className="mb-4 flex items-center justify-center gap-4">
          <button
            onClick={() => setQty((v) => Math.max(1, v - 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600"
          >
            <Minus size={18} />
          </button>
          <span className="min-w-[3ch] text-center text-2xl font-bold text-gray-800">
            {qty}
          </span>
          <button
            onClick={() => setQty((v) => v + 1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600"
          >
            <Plus size={18} />
          </button>
        </div>

        <button
          onClick={submit}
          disabled={saving || qty < 1}
          className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Menyimpan\u2026" : `Tambah ${qty} item`}
        </button>
      </motion.div>
    </motion.div>
  )
}

/* ── Stock Item Row ─────────────────────────────── */
function StockRow({
  product,
  onAddStock,
}: {
  product: Product
  onAddStock: (p: Product) => void
}) {
  const low = product.stok_aktual <= product.minimum_stok

  return (
    <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
          low ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-500"
        }`}
      >
        {low ? <AlertTriangle size={18} /> : <Package size={18} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate text-sm font-medium text-gray-800">
          {product.nama}
          {low && (
            <span className="ml-1.5 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-600">
              minim
            </span>
          )}
        </p>
        <p className="text-xs text-gray-400">
          Stok: <span className={low ? "font-semibold text-red-500" : "font-medium text-gray-600"}>{product.stok_aktual}</span>
          {" \u00B7 "}
          {rp(product.harga_jual)}
        </p>
      </div>
      <button
        onClick={() => onAddStock(product)}
        className="flex shrink-0 items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 active:bg-blue-100"
      >
        <Plus size={14} />
        Stok
      </button>
    </div>
  )
}

/* ── Stock Page ─────────────────────────────────── */
export default function StockPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [editTarget, setEditTarget] = useState<Product | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Product[]>("/products/")
      setProducts(data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="space-y-3 px-4 pt-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-200" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3 px-4 pb-6 pt-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        Daftar Stok Barang
      </p>

      {products.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">
          Belum ada produk
        </p>
      ) : (
        products.map((p) => (
          <StockRow key={p.id} product={p} onAddStock={setEditTarget} />
        ))
      )}

      <AnimatePresence>
        {editTarget && (
          <AddStockModal
            product={editTarget}
            onClose={() => setEditTarget(null)}
            onDone={load}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
