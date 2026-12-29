"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CircleCheck, Minus, Plus, Trash2 } from "lucide-react";
import { createSale, errorText } from "@/lib/api";
import { money, normalize, parseMoney, round2 } from "@/lib/format";
import type { Id } from "@/lib/types";
import { emptyDraft, useStore } from "./store";
import { DataGate, Empty, Field, FormError, MoneyInput, PageHeader, ProductImage, SearchInput, StockBadge } from "./ui";

export function NewSale() {
  const { products, sales, refresh, draft, setDraft } = useStore();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ customer: string; total: number; paid: number } | null>(null);
  const checkout = useRef<HTMLElement>(null);
  const [checkoutVisible, setCheckoutVisible] = useState(false);

  const cart = useMemo(() => draft.lines.flatMap((l) => {
    const product = products.find((p) => p.id === l.productId);
    return product ? [{ product, quantity: l.quantity }] : [];
  }), [draft.lines, products]);

  const total = round2(cart.reduce((t, l) => t + l.product.price * l.quantity, 0));
  const units = cart.reduce((t, l) => t + l.quantity, 0);
  const paid = draft.full ? total : draft.paid.trim() ? parseMoney(draft.paid) : 0;
  const due = round2(total - (paid || 0));

  const list = useMemo(() => {
    const q = normalize(query);
    // Los agotados van al final.
    return products.filter((p) => normalize(p.name).includes(q)).sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0));
  }, [products, query]);

  const customers = useMemo(() => [...new Set(sales.map((s) => s.customer_name))].sort(), [sales]);

  const hasCart = cart.length > 0;
  useEffect(() => {
    if (!checkout.current) return;
    const io = new IntersectionObserver(([e]) => setCheckoutVisible(e.isIntersecting), { rootMargin: "0px 0px -160px" });
    io.observe(checkout.current);
    return () => io.disconnect();
  }, [hasCart, done]);

  function setQty(id: Id, quantity: number) {
    setError("");
    setDraft((d) => ({
      ...d,
      lines: quantity <= 0 ? d.lines.filter((l) => l.productId !== id)
        : d.lines.some((l) => l.productId === id) ? d.lines.map((l) => (l.productId === id ? { ...l, quantity } : l))
        : [...d.lines, { productId: id, quantity }],
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const customer = draft.customer.trim();
    const short = cart.find((l) => l.quantity > l.product.stock);
    if (!cart.length) return setError("Agrega al menos un producto.");
    if (!customer) return setError("Escribe el nombre del cliente.");
    if (short) return setError(`Solo quedan ${short.product.stock} de "${short.product.name}". Ajusta la cantidad.`);
    if (Number.isNaN(paid)) return setError("Revisa el monto abonado: escribe solo números.");
    if (paid > total) return setError(`El abono no puede pasar del total (${money(total)}).`);
    setBusy(true);
    setError("");
    try {
      await createSale({
        customer, notes: draft.notes.trim(), expectedTotal: total, paid,
        lines: cart.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      });
      setDone({ customer, total, paid });
      setDraft(emptyDraft);
      setQuery("");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
      void refresh();
    }
  }

  if (done) {
    const owes = round2(done.total - done.paid);
    return (
      <div role="status" className="tarjeta mx-auto mt-4 max-w-md p-7 text-center md:mt-12">
        <CircleCheck className="mx-auto mb-4 size-12 text-verde" aria-hidden />
        <h1 className="mb-1 text-2xl font-medium">Venta registrada</h1>
        <p className="mb-6 break-words text-tenue">{done.customer}</p>
        <dl className="mb-6 space-y-2 rounded-2xl bg-crema p-4 text-left">
          <Row label="Total" value={money(done.total)} />
          <Row label="Pagado" value={money(done.paid)} />
          <Row label="Queda debiendo" value={money(owes)} tone={owes > 0 ? "text-rojo" : "text-verde"} />
        </dl>
        <div className="grid gap-2">
          <button className="btn-1 h-12" onClick={() => setDone(null)}>Registrar otra venta</button>
          <Link href="/ventas" className="btn-2 h-12">Ver ventas</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Registrar venta" />
      <DataGate>
        {products.length === 0 ? (
          <Empty title="Primero agrega productos al inventario."><Link href="/inventario" className="btn-1">Ir al inventario</Link></Empty>
        ) : (
          <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
            <section aria-labelledby="t-productos" className="min-w-0">
              <h2 id="t-productos" className="mb-3 text-xl font-medium">Productos</h2>
              <SearchInput label="Buscar producto" value={query} onChange={setQuery} />
              <ul className="tarjeta mt-3 divide-y divide-borde">
                {list.length === 0 && <li className="p-6 text-center text-tenue">Ningún producto coincide con la búsqueda.</li>}
                {list.map((p) => {
                  const qty = draft.lines.find((l) => l.productId === p.id)?.quantity ?? 0;
                  return (
                    <li key={p.id} className={`flex items-center gap-3 p-3 ${p.stock <= 0 && !qty ? "opacity-60" : ""}`}>
                      <ProductImage src={p.image_url} sizes="64px" className="size-16 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 break-words text-sm font-semibold leading-snug">{p.name}</p>
                        <p className="mb-1 mt-0.5 text-sm tabular-nums">{money(p.price)}</p>
                        <StockBadge stock={p.stock} />
                      </div>
                      {qty > 0 ? <Stepper name={p.name} qty={qty} max={p.stock} onChange={(n) => setQty(p.id, n)} /> : (
                        <button type="button" className="btn-2" disabled={p.stock <= 0} onClick={() => setQty(p.id, 1)} aria-label={`Agregar ${p.name}`}>
                          <Plus className="size-4" aria-hidden /> Agregar
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <section ref={checkout} aria-labelledby="t-venta" className="tarjeta min-w-0 scroll-mt-20 space-y-5 p-5 lg:sticky lg:top-8">
              <h2 id="t-venta" className="text-xl font-medium">Detalle de la venta</h2>
              {cart.length === 0 ? <p className="rounded-xl bg-crema p-4 text-sm text-tenue">Agrega productos para ver el total.</p> : (
                <ul className="space-y-3">
                  {cart.map(({ product: p, quantity }) => (
                    <li key={p.id} className="flex items-start gap-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold">{p.name}</p>
                        <p className="tabular-nums text-tenue">{quantity} × {money(p.price)}</p>
                        {quantity > p.stock && <p className="font-semibold text-rojo">Solo quedan {p.stock}</p>}
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums">{money(p.price * quantity)}</span>
                      <button type="button" onClick={() => setQty(p.id, 0)} aria-label={`Quitar ${p.name}`}
                        className="-my-2.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-tenue hover:text-rojo"><Trash2 className="size-4" aria-hidden /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-baseline justify-between border-t border-borde pt-4">
                <span className="font-semibold">Total</span><span className="text-2xl font-bold tabular-nums">{money(total)}</span>
              </div>

              <Field label="Cliente">
                <input className="campo" list="clientes" value={draft.customer} autoComplete="off" placeholder="Nombre del cliente"
                  onChange={(e) => { setDraft((d) => ({ ...d, customer: e.target.value })); setError(""); }} />
              </Field>
              <datalist id="clientes">{customers.map((c) => <option key={c} value={c} />)}</datalist>

              <div className="space-y-2">
                <Field label="¿Cuánto pagó?">
                  <MoneyInput value={draft.full ? total.toFixed(2) : draft.paid}
                    onChange={(e) => { setDraft((d) => ({ ...d, full: false, paid: e.target.value })); setError(""); }} />
                </Field>
                <button type="button" aria-pressed={draft.full} disabled={!cart.length}
                  onClick={() => { setDraft((d) => ({ ...d, full: !d.full, paid: "" })); setError(""); }}
                  className={`w-full ${draft.full ? "btn-1" : "btn-2"}`}>
                  {draft.full && <CircleCheck className="size-4" aria-hidden />} Pagó completo
                </button>
                {cart.length > 0 && !Number.isNaN(paid) && (
                  <p aria-live="polite" className={`rounded-xl px-3.5 py-3 text-sm font-semibold tabular-nums ${due === 0 ? "bg-verde-claro text-verde" : due < 0 ? "bg-rojo-claro text-rojo" : "bg-ambar-claro text-ambar"}`}>
                    {due === 0 ? "Pagado completo" : due < 0 ? "El abono es mayor que el total" : `Queda debiendo ${money(due)}`}
                  </p>
                )}
              </div>

              <Field label="Notas (opcional)">
                <textarea className="campo h-auto! py-3" rows={2} value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} />
              </Field>
              <FormError>{error}</FormError>
              <button className="btn-1 h-12 w-full" disabled={busy || !cart.length}>{busy ? "Registrando…" : "Confirmar venta"}</button>
            </section>

            {cart.length > 0 && !checkoutVisible && (
              <button type="button" onClick={() => checkout.current?.scrollIntoView({ behavior: "smooth" })}
                className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex h-14 items-center justify-between rounded-2xl bg-bosque px-5 font-semibold text-white shadow-lg lg:hidden md:bottom-6 md:left-64">
                <span className="tabular-nums">{units} {units === 1 ? "producto" : "productos"}, {money(total)}</span><span>Continuar</span>
              </button>
            )}
          </form>
        )}
      </DataGate>
    </>
  );
}

function Row({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-tenue">{label}</dt><dd className={`font-bold tabular-nums ${tone}`}>{value}</dd></div>;
}

function Stepper({ name, qty, max, onChange }: { name: string; qty: number; max: number; onChange: (n: number) => void }) {
  const b = "grid size-11 place-items-center text-bosque hover:bg-salvia-claro disabled:opacity-30";
  return (
    <div role="group" aria-label={`Cantidad de ${name}`} className="flex shrink-0 items-center overflow-hidden rounded-xl border border-salvia">
      <button type="button" className={b} onClick={() => onChange(qty - 1)} aria-label="Quitar uno"><Minus className="size-4" aria-hidden /></button>
      <span className={`min-w-6 text-center text-sm font-bold tabular-nums ${qty > max ? "text-rojo" : ""}`}>{qty}</span>
      <button type="button" className={b} disabled={qty >= max} onClick={() => onChange(qty + 1)} aria-label="Agregar uno"><Plus className="size-4" aria-hidden /></button>
    </div>
  );
}
