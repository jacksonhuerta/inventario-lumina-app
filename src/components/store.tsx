"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { errorText, fetchProducts, fetchSales } from "@/lib/api";
import type { CartLine, Product, Sale } from "@/lib/types";

export type Draft = { customer: string; notes: string; lines: CartLine[]; full: boolean; paid: string };
export const emptyDraft: Draft = { customer: "", notes: "", lines: [], full: false, paid: "" };

type Store = {
  products: Product[];
  sales: Sale[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  toast: (message: string) => void;
  draft: Draft;
  setDraft: React.Dispatch<React.SetStateAction<Draft>>;
};

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore fuera de StoreProvider");
  return s;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const request = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const refresh = useCallback(async () => {
    const n = ++request.current;
    try {
      const [p, s] = await Promise.all([fetchProducts(), fetchSales()]);
      if (n !== request.current) return; // ya hay una carga más reciente
      setProducts(p);
      setSales(s);
      setError(null);
    } catch (e) {
      if (n === request.current) setError(errorText(e));
    } finally {
      if (n === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const toast = useCallback((m: string) => {
    clearTimeout(timer.current);
    setMessage(m);
    timer.current = setTimeout(() => setMessage(null), 3500);
  }, []);

  const value = useMemo(
    () => ({ products, sales, loading, error, refresh, toast, draft, setDraft }),
    [products, sales, loading, error, refresh, toast, draft],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-20 z-50 flex justify-center md:top-6">
        {message && (
          <p className="flex items-center gap-2 rounded-full bg-carbon px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            <Check className="size-4 shrink-0 text-salvia" aria-hidden /> {message}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}
