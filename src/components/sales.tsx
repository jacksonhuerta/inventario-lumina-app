"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { HandCoins, Trash2 } from "lucide-react";
import { deleteSale, errorText } from "@/lib/api";
import { formatDate, money, normalize } from "@/lib/format";
import type { Sale } from "@/lib/types";
import { PaymentModal } from "./payment-modal";
import { useStore } from "./store";
import { Chips, DataGate, Empty, FormError, Modal, PageHeader, SearchInput, StatusBadge } from "./ui";

const STEP = 40;

export function Sales() {
  const { sales } = useStore();
  const params = useSearchParams();
  const [filter, setFilter] = useState<"all" | "due" | "paid">(params.get("estado") === "por-cobrar" ? "due" : "all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(STEP);
  const [paying, setPaying] = useState<Sale | null>(null);
  const [deleting, setDeleting] = useState<Sale | null>(null);

  const list = useMemo(() => {
    const q = normalize(query);
    return sales.filter((s) => normalize(s.customer_name).includes(q)
      && (filter === "all" || (filter === "paid" ? s.status === "pagado" : s.status !== "pagado")));
  }, [sales, query, filter]);

  return (
    <>
      <PageHeader title="Ventas y cobros" />
      <DataGate>
        {sales.length === 0 ? (
          <Empty title="Todavía no hay ventas."><Link href="/vender" className="btn-1">Registrar la primera</Link></Empty>
        ) : (
          <>
            <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
              <SearchInput label="Buscar cliente" value={query} onChange={(v) => { setQuery(v); setLimit(STEP); }} />
              <Chips label="Filtrar por estado" value={filter} onChange={(v) => { setFilter(v); setLimit(STEP); }}
                options={[{ value: "all", label: "Todas" }, { value: "due", label: "Por cobrar" }, { value: "paid", label: "Pagadas" }]} />
            </div>
            {list.length === 0 && <Empty title="Ninguna venta coincide con estos filtros." />}
            <ul className="grid items-start gap-3 lg:grid-cols-2">
              {list.slice(0, limit).map((s) => <SaleCard key={s.id} sale={s} onPay={() => setPaying(s)} onDelete={() => setDeleting(s)} />)}
            </ul>
            {list.length > limit && <button className="btn-2 mt-4 w-full" onClick={() => setLimit(limit + STEP)}>Mostrar más ({list.length - limit})</button>}
          </>
        )}
      </DataGate>
      {paying && <PaymentModal sales={[paying]} onClose={() => setPaying(null)} />}
      {deleting && <DeleteModal sale={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

function SaleCard({ sale: s, onPay, onDelete }: { sale: Sale; onPay: () => void; onDelete: () => void }) {
  const owes = s.balance_due > 0;
  return (
    <li className="tarjeta p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="break-words font-semibold">{s.customer_name}</p><p className="text-sm text-tenue">{formatDate(s.created_at)}</p></div>
        <StatusBadge status={s.status} />
      </div>
      <ul className="my-4 space-y-1.5 text-sm">
        {s.sale_items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3"><span className="min-w-0 break-words">{i.quantity} × {i.product_name}</span>
            <span className="shrink-0 tabular-nums text-tenue">{money(i.subtotal)}</span></li>
        ))}
      </ul>
      {s.notes && <p className="mb-4 whitespace-pre-line break-words text-sm text-tenue">Nota: {s.notes}</p>}
      <dl className="grid grid-cols-3 gap-2 border-t border-borde pt-3 text-sm">
        <div><dt className="text-tenue">Total</dt><dd className="font-bold tabular-nums">{money(s.total_amount)}</dd></div>
        <div><dt className="text-tenue">Pagado</dt><dd className="font-bold tabular-nums">{money(s.amount_paid)}</dd></div>
        <div><dt className="text-tenue">Debe</dt><dd className={`font-bold tabular-nums ${owes ? "text-rojo" : ""}`}>{money(s.balance_due)}</dd></div>
      </dl>
      <div className="mt-4 flex justify-end gap-2">
        {owes && <button className="btn-1 flex-1" onClick={onPay}><HandCoins className="size-4" aria-hidden /> Registrar abono</button>}
        <button className="btn text-rojo hover:bg-rojo-claro" onClick={onDelete} aria-label={`Eliminar venta de ${s.customer_name}`}><Trash2 className="size-4" aria-hidden /> Eliminar</button>
      </div>
    </li>
  );
}

function DeleteModal({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm() {
    setBusy(true);
    try {
      await deleteSale(sale.id);
      onClose();
      toast("Venta eliminada y stock restaurado");
      void refresh();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Modal title="¿Eliminar esta venta?" onClose={onClose} busy={busy}>
      <div className="space-y-4">
        <p>Se eliminará la venta de <strong>{sale.customer_name}</strong> por <strong>{money(sale.total_amount)}</strong>. Los productos volverán al stock automáticamente.</p>
        <p className="text-sm text-tenue">Esta acción no se puede deshacer.</p>
        <FormError>{error}</FormError>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-2 h-12" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn-rojo h-12" onClick={confirm} disabled={busy}>{busy ? "Eliminando…" : "Eliminar venta"}</button>
        </div>
      </div>
    </Modal>
  );
}
