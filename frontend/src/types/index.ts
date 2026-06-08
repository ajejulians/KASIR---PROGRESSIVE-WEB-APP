export interface Product {
  id: number
  nama: string
  harga_modal: number
  harga_jual: number
  stok_aktual: number
  minimum_stok: number
  is_low_stock: boolean
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface TransactionPayload {
  items: { produk_id: number; kuantitas: number }[]
}

export interface TransactionResponse {
  id: number
  waktu_transaksi: string
  total_harga: number
  total_keuntungan: number
  low_stock_items: string[] | null
}

export interface TransactionDetailItem {
  id: number
  produk_id: number
  produk_nama: string
  kuantitas: number
  harga_jual_saat_itu: number
}

export interface TransactionListItem {
  id: number
  waktu_transaksi: string
  total_harga: number
  total_keuntungan: number
  items: TransactionDetailItem[]
}

export interface DailyReport {
  tanggal: string
  total_transaksi: number
  total_penjualan: number
  total_keuntungan: number
}
