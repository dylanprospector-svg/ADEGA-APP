'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { cartCount, cartSubtotal, round2 } from '@/lib/pricing';
import type { CartItem, OrderItemOption } from '@/lib/types';

const STORAGE_KEY = 'adega:cart:v1';

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  /** true depois de ler o localStorage — evita renderizar totais errados. */
  ready: boolean;
  add: (item: Omit<CartItem, 'key'>) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  setNotes: (key: string, notes: string) => void;
  clear: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

/** Chave estável: mesmo produto com mesmos complementos empilha quantidade. */
export function cartKey(productId: string, options: OrderItemOption[]): string {
  const signature = [...options]
    .map((o) => `${o.option}:${o.item}`)
    .sort()
    .join('|');
  return signature ? `${productId}#${signature}` : productId;
}

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.key === 'string' &&
    typeof item.product_id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.unit_price === 'number' &&
    typeof item.quantity === 'number' &&
    item.quantity > 0 &&
    Array.isArray(item.options)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Carrega o carrinho salvo.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.filter(isCartItem));
      }
    } catch {
      // Carrinho corrompido ou storage indisponível: começa vazio.
    }
    setReady(true);
  }, []);

  // Persiste a cada mudança (só depois da carga, para não apagar o salvo).
  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Sem persistência o carrinho vale apenas para a sessão atual.
    }
  }, [items, ready]);

  const add = useCallback((incoming: Omit<CartItem, 'key'>) => {
    const key = cartKey(incoming.product_id, incoming.options);
    setItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: item.quantity + incoming.quantity,
                // A observação mais recente prevalece.
                notes: incoming.notes || item.notes,
              }
            : item,
        );
      }
      return [...current, { ...incoming, key, unit_price: round2(incoming.unit_price) }];
    });
    setIsOpen(true);
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((item) => item.key !== key)
        : current.map((item) => (item.key === key ? { ...item, quantity } : item)),
    );
  }, []);

  const remove = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const setNotes = useCallback((key: string, notes: string) => {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, notes: notes || null } : item)),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: cartCount(items),
      subtotal: cartSubtotal(items),
      ready,
      add,
      setQuantity,
      remove,
      setNotes,
      clear,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
    }),
    [items, ready, isOpen, add, setQuantity, remove, setNotes, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart precisa estar dentro de <CartProvider>.');
  return context;
}
