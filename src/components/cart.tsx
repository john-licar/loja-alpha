"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { lineKey, type Choice } from "@/lib/options";
import { track } from "./track";

/** Cada combinação de produto, cor, tamanho e foto é uma linha do carrinho (veja lineKey). */
export type CartItem = Choice & {
  id: number;
  slug: string;
  name: string;
  price: number; // centavos
  image: string | null;
  qty: number;
  maxQty: number | null;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (item: Omit<CartItem, "qty">, qty?: number, opts?: { silent?: boolean }) => void;
  setQty: (key: string, qty: number) => void;
  /** Define a quantidade exata de uma linha (0 remove). Usado pela Ana. */
  put: (item: Omit<CartItem, "qty">, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  sheetOpen: boolean;
  lastAdded: CartItem | null;
  closeSheet: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "alphastore.cart.v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const clamp = (qty: number, max: number | null) => Math.max(1, max ? Math.min(qty, max) : Math.min(qty, 999));

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1, opts?: { silent?: boolean }) => {
    track(item.id, "cart");
    let added: CartItem | null = null;
    const key = lineKey(item);
    setItems((prev) => {
      const found = prev.find((i) => lineKey(i) === key);
      if (found) {
        added = { ...found, ...item, qty: clamp(found.qty + qty, item.maxQty) };
        return prev.map((i) => (lineKey(i) === key ? added! : i));
      }
      added = { ...item, qty: clamp(qty, item.maxQty) };
      return [...prev, added];
    });
    if (opts?.silent) return;
    setTimeout(() => {
      setLastAdded(added);
      setSheetOpen(true);
    }, 0);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setItems((prev) => prev.map((i) => (lineKey(i) === key ? { ...i, qty: clamp(qty, i.maxQty) } : i)));
  }, []);

  const put = useCallback((item: Omit<CartItem, "qty">, qty: number) => {
    const key = lineKey(item);
    setItems((prev) => {
      if (qty <= 0) return prev.filter((i) => lineKey(i) !== key);
      const next = { ...item, qty: clamp(qty, item.maxQty) };
      return prev.some((i) => lineKey(i) === key) ? prev.map((i) => (lineKey(i) === key ? next : i)) : [...prev, next];
    });
  }, []);

  const remove = useCallback((key: string) => setItems((prev) => prev.filter((i) => lineKey(i) !== key)), []);
  const clear = useCallback(() => setItems([]), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const value = useMemo<CartCtx>(() => {
    const count = items.reduce((a, i) => a + i.qty, 0);
    const subtotal = items.reduce((a, i) => a + i.qty * i.price, 0);
    return { items, count, subtotal, ready, add, setQty, put, remove, clear, sheetOpen, lastAdded, closeSheet };
  }, [items, ready, add, setQty, put, remove, clear, sheetOpen, lastAdded, closeSheet]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fora do CartProvider");
  return c;
}
