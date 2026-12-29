"use client";

import Image from "next/image";
import { useEffect, useId, useRef } from "react";
import { Leaf, Search, TriangleAlert, X } from "lucide-react";
import { useStore } from "./store";
import type { Sale } from "@/lib/types";

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-5 flex min-h-11 items-center justify-between gap-4 md:mb-7">
      <h1 className="text-[1.75rem] font-medium leading-tight md:text-4xl">{title}</h1>
      {children}
    </header>
  );
}

/** Estados de carga y error compartidos por todas las secciones. */
export function DataGate({ children }: { children: React.ReactNode }) {
  const { loading, error, refresh, products, sales } = useStore();
  if (loading) {
    return (
      <div role="status" aria-label="Cargando" className="grid animate-pulse gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl bg-borde/70" />)}
      </div>
    );
  }
  const hasData = products.length > 0 || sales.length > 0;
  return (
    <>
      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-rojo-claro p-4 text-sm text-rojo">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1 basis-52 break-words">{error}</p>
          <button className="btn-2" onClick={() => void refresh()}>Reintentar</button>
        </div>
      )}
      {(!error || hasData) && children}
    </>
  );
}

export function Modal({ title, onClose, busy, children }: {
  title: string; onClose: () => void; busy?: boolean; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-white text-carbon md:m-auto md:max-w-lg md:rounded-3xl"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-borde bg-white py-2.5 pl-5 pr-2.5">
        <h2 id={id} className="min-w-0 truncate text-xl font-medium">{title}</h2>
        <button type="button" onClick={onClose} disabled={busy} aria-label="Cerrar"
          className="grid size-11 shrink-0 place-items-center rounded-xl text-tenue hover:bg-salvia-claro">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-tenue">{hint}</span>}
    </label>
  );
}

export function MoneyInput(props: Omit<React.ComponentProps<"input">, "type">) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-tenue">RD$</span>
      <input {...props} inputMode="decimal" autoComplete="off" placeholder={props.placeholder ?? "0.00"}
        className="campo pl-13! tabular-nums" />
    </span>
  );
}

export function SearchInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <span className="relative block">
      <Search className="pointer-events-none absolute left-3.5 top-3.5 size-5 text-tenue" aria-hidden />
      <input type="search" aria-label={label} placeholder={label} value={value}
        onChange={(e) => onChange(e.target.value)} className="campo pl-11!" />
    </span>
  );
}

export function Chips<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
            value === o.value ? "border-bosque bg-bosque text-white" : "border-salvia bg-white text-bosque hover:bg-salvia-claro"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return children ? <p role="alert" className="rounded-xl bg-rojo-claro px-3.5 py-3 text-sm text-rojo">{children}</p> : null;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="tarjeta flex flex-col items-center gap-3 px-6 py-10 text-center">
      <Leaf className="size-7 text-salvia" aria-hidden />
      <p className="text-tenue">{title}</p>
      {children}
    </div>
  );
}

export function ProductImage({ src, sizes, className }: { src: string | null; sizes: string; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-salvia-claro ${className}`}>
      {src ? <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
        : <Leaf className="absolute inset-0 m-auto size-1/3 text-salvia" aria-hidden />}
    </span>
  );
}

const badge = "inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold";

export function StockBadge({ stock }: { stock: number }) {
  const c = stock <= 0 ? "bg-rojo-claro text-rojo" : stock <= 3 ? "bg-ambar-claro text-ambar" : "bg-salvia-claro text-bosque";
  return <span className={`${badge} ${c}`}>{stock <= 0 ? "Agotado" : `${stock} en stock`}</span>;
}

export function StatusBadge({ status }: { status: Sale["status"] }) {
  const s = {
    pagado: ["bg-verde-claro text-verde", "Pagado"],
    parcial: ["bg-ambar-claro text-ambar", "Parcial"],
    pendiente: ["bg-rojo-claro text-rojo", "Pendiente"],
  }[status];
  return <span className={`${badge} ${s[0]}`}>{s[1]}</span>;
}
