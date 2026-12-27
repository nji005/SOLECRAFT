"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AvailabilityStatus } from "@/shared/types/product";

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  brandName: string;
  sku: string;
  colorway: string;
  sizeEu: string;
  sizeUs: string;
  price: number;
  compareAtPrice: number | null;
  availabilityType: AvailabilityStatus;
  poEtaDays: number | null;
  stock: number;
  quantity: number;
  imageUrl: string | null;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  addItem: (
    item: Omit<CartItem, "quantity">,
    quantity?: number,
    openDrawer?: boolean
  ) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      hasHydrated: false,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      addItem: (incoming, quantity = 1, openDrawer = true) =>
        set((state) => {
          const safeQty = Math.max(1, quantity);
          const existing = state.items.find(
            (i) => i.variantId === incoming.variantId
          );

          if (existing) {
            const maxAllowed = Math.max(1, incoming.stock);
            const nextQty = Math.min(existing.quantity + safeQty, maxAllowed);
            return {
              items: state.items.map((i) =>
                i.variantId === incoming.variantId
                  ? { ...i, ...incoming, quantity: nextQty }
                  : i
              ),
              isOpen: openDrawer ? true : state.isOpen,
            };
          }

          return {
            items: [
              ...state.items,
              {
                ...incoming,
                quantity: Math.min(safeQty, Math.max(1, incoming.stock)),
              },
            ],
            isOpen: openDrawer ? true : state.isOpen,
          };
        }),

      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),

      updateQuantity: (variantId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((i) => i.variantId !== variantId),
            };
          }
          return {
            items: state.items.map((i) =>
              i.variantId === variantId
                ? { ...i, quantity: Math.min(quantity, Math.max(1, i.stock)) }
                : i
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    {
      name: "solecraft-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

export function selectCartCount(state: CartState): number {
  return state.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function selectCartSubtotal(state: CartState): number {
  return state.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
