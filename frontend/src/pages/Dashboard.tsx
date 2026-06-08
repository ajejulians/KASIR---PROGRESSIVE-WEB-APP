import { useState, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Receipt,
  TrendingUp,
  DollarSign,
  Package,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import type { DailyReport, TransactionListItem } from "../types"
import api from "../services/api"

/* ── format helpers ────────────────────────────── */
const rp = (n: number) => `Rp${n.toLocaleString("id-ID")}`
const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  })

/* ── Stat Card ──────────────────────────────────── */
function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof DollarSign
  label: string
  value: string
  color: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-gray-500">{label}</p>
        <p className="truncate text-sm font-bold text-gray-800">{value}</p>
      </div>
    </div>
  )
}

/* ── Transaction Accordion ──────────────────────── */
function TransactionCard({ t }: { t: TransactionListItem }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-gray-50"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
          <Receipt size={16} className="text-gray-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800">
            Transaksi #{t.id}
          </p>
          <p className="text-xs text-gray-400">{time(t.waktu_transaksi)}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-gray-800">{rp(t.total_harga)}</p>
        </div>
        {expanded ? (
          <ChevronUp size={16} className="text-gray-400 shrink-0" />
        ) : (
          <ChevronDown size={16} className="text-gray-400 shrink-0" />
        )}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-100 px-4 py-2">
              {t.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-1.5 text-sm"
                >
                  <span className="text-gray-600">
                    {item.produk_nama}{" "}
                    <span className="text-gray-400">
                      ({item.kuantitas}x)
                    </span>
                  </span>
                  <span className="font-medium text-gray-700">
                    {rp(item.harga_jual_saat_itu * item.kuantitas)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-dashed border-gray-200 py-1.5 text-sm">
                <span className="text-xs text-gray-400">Keuntungan</span>
                <span className="font-medium text-green-600">
                  +{rp(t.total_keuntungan)}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ── Dashboard Page ─────────────────────────────── */
export default function Dashboard() {
  const [report, setReport] = useState<DailyReport | null>(null)
  const [transactions, setTransactions] = useState<TransactionListItem[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [rep, txns] = await Promise.all([
        api.get<DailyReport>("/reports/daily/"),
        api.get<TransactionListItem[]>("/transactions/"),
      ])
      setReport(rep.data)
      setTransactions(txns.data)
    } catch {
      // silently fail — user will see empty state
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
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-xl bg-gray-200"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4 px-4 pb-6 pt-4">
      {/* Date */}
      {report && (
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
          {report.tanggal}
        </p>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={Receipt}
          label="Transaksi"
          value={report ? `${report.total_transaksi} kali` : "-"}
          color="bg-blue-500"
        />
        <StatCard
          icon={DollarSign}
          label="Penjualan"
          value={report ? rp(report.total_penjualan) : "-"}
          color="bg-emerald-500"
        />
        <StatCard
          icon={TrendingUp}
          label="Keuntungan"
          value={report ? rp(report.total_keuntungan) : "-"}
          color="bg-violet-500"
        />
        <StatCard
          icon={Package}
          label="Produk Terjual"
          value={
            transactions.length > 0
              ? `${transactions.reduce(
                  (s, t) => s + t.items.reduce((s2, i) => s2 + i.kuantitas, 0),
                  0,
                )} pcs`
              : "0 pcs"
          }
          color="bg-amber-500"
        />
      </div>

      {/* Transactions list */}
      <div>
        <h2 className="mb-2 text-sm font-semibold text-gray-700">
          Transaksi Hari Ini
        </h2>
        {transactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">
            Belum ada transaksi hari ini
          </p>
        ) : (
          <div className="space-y-2">
            {transactions.map((t) => (
              <TransactionCard key={t.id} t={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
