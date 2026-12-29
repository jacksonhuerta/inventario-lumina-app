"use client";

import { useState } from "react";
import { addPayment, errorText } from "@/lib/api";
import { formatDate, money, parseMoney, round2 } from "@/lib/format";
import type { Sale } from "@/lib/types";
import { useStore } from "./store";
import { Field, FormError, Modal, MoneyInput } from "./ui";

/** Recibe una o varias ventas con deuda del mismo cliente. */
export function PaymentModal({ sales, onClose }: { sales: Sale[]; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sale = sales[index];
  const amount = parseMoney(text);
  const over = amount > sale.balance_due;
  const left = round2(sale.balance_due - (amount || 0));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!(amount > 0)) return setError("Escribe un monto mayor que cero.");
    if (over) return setError(`El abono no puede pasar de ${money(sale.balance_due)}.`);
    setBusy(true);
    try {
      await addPayment(sale, amount);
      onClose();
      toast(left === 0 ? "Venta saldada" : `Abono de ${money(amount)} registrado`);
      void refresh();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
      void refresh();
    }
  }

  return (
    <Modal title="Registrar abono" onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-end justify-between gap-3 rounded-2xl bg-salvia-claro p-4">
          <p className="min-w-0 break-words font-semibold">{sale.customer_name}</p>
          <p className="shrink-0 text-right text-sm text-tenue">Debe
            <span className="block text-lg font-bold tabular-nums text-carbon">{money(sale.balance_due)}</span></p>
        </div>
        {sales.length > 1 && (
          <Field label="Venta a la que se aplica">
            <select className="campo" value={index} onChange={(e) => { setIndex(Number(e.target.value)); setText(""); setError(""); }}>
              {sales.map((s, i) => <option key={s.id} value={i}>{formatDate(s.created_at)}: debe {money(s.balance_due)}</option>)}
            </select>
          </Field>
        )}
        <Field label="Monto del abono">
          <MoneyInput autoFocus value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
        </Field>
        <button type="button" className="btn-2 w-full" onClick={() => { setText(sale.balance_due.toFixed(2)); setError(""); }}>
          Liquidar todo ({money(sale.balance_due)})
        </button>
        {amount > 0 && !over && (
          <p className="text-sm text-tenue">{left === 0 ? "Queda saldada." : <>Quedará debiendo <strong className="text-carbon">{money(left)}</strong>.</>}</p>
        )}
        <FormError>{error}</FormError>
        <button className="btn-1 h-12 w-full" disabled={busy}>{busy ? "Guardando…" : "Guardar abono"}</button>
      </form>
    </Modal>
  );
}
