import { create } from "zustand"
import type { Product, CartItem, TransactionResponse } from "../types"
import api from "../services/api"

function calcTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.product.harga_jual * i.quantity, 0)
}

export interface CartState {
  cartItems: CartItem[]
  totalPrice: number
  isProcessing: boolean
  addToCart: (product: Product) => void
  removeFromCart: (productId: number) => void
  updateQuantity: (productId: number, qty: number) => void
  clearCart: () => void
  checkout: () => Promise<TransactionResponse>
}

export const useCartStore = create<CartState>((set, get) => ({
  cartItems: [],
  totalPrice: 0,
  isProcessing: false,

  addToCart: (product) =>
    set((state) => {
      const exists = state.cartItems.find(
        (i) => i.product.id === product.id,
      )
      const items = exists
        ? state.cartItems.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: i.quantity + 1 }
              : i,
          )
        : [...state.cartItems, { product, quantity: 1 }]
      return { cartItems: items, totalPrice: calcTotal(items) }
    }),

  removeFromCart: (productId) =>
    set((state) => {
      const items = state.cartItems.filter(
        (i) => i.product.id !== productId,
      )
      return { cartItems: items, totalPrice: calcTotal(items) }
    }),

  updateQuantity: (productId, qty) =>
    set((state) => {
      if (qty < 1) {
        const items = state.cartItems.filter(
          (i) => i.product.id !== productId,
        )
        return { cartItems: items, totalPrice: calcTotal(items) }
      }
      const items = state.cartItems.map((i) =>
        i.product.id === productId ? { ...i, quantity: qty } : i,
      )
      return { cartItems: items, totalPrice: calcTotal(items) }
    }),

  clearCart: () => set({ cartItems: [], totalPrice: 0 }),

  checkout: async () => {
    set({ isProcessing: true })
    try {
      const { cartItems } = get()
      const { data } = await api.post<TransactionResponse>(
        "/transactions/",
        {
          items: cartItems.map((i) => ({
            produk_id: i.product.id,
            kuantitas: i.quantity,
          })),
        },
      )
      set({ cartItems: [], totalPrice: 0 })
      return data
    } finally {
      set({ isProcessing: false })
    }
  },
}))
