"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HandCoins, PackageSearch, Plus, ShoppingBag, TrendingUp } from "lucide-react";
import { money, normalize, round2 } from "@/lib/format";
import type { Sale } from "@/lib/types";
import { PaymentModal } from "./payment-modal";
import { useStore } from "./store";
import { DataGate, Empty, PageHeader } from "./ui";

export function Dashboard() {
  const { products, sales } = useStore();
  const [paying, setPaying] = useState<Sale[] | null>(null);

  const totals = useMemo(() => ({
    sold: round2(sales.reduce((t, s) => t + s.total_amount, 0)),
    profit: round2(sales.reduce((t, s) => t + s.sale_items.reduce((u, i) => u + (i.unit_price - i.unit_cost) * i.quantity, 0), 0)),
    due: round2(sales.reduce((t, s) => t + s.balance_due, 0)),
    low: products.filter((p) => p.stock <= 3).length,
  }), [products, sales]);

  // Un cliente puede deber varias ventas: se agrupan, con la más antigua primero.
  const debtors = useMemo(() => {
    const map = new Map<string, Sale[]>();
    for (const s of sales) {
      if (s.balance_due <= 0) continue;
      const k = normalize(s.customer_name);
      map.set(k, [s, ...(map.get(k) ?? [])]);
    }
    return [...map.entries()]
      .map(([key, list]) => ({ key, list, due: round2(list.reduce((t, s) => t + s.balance_due, 0)) }))
      .sort((a, b) => b.due - a.due);
  }, [sales]);

  const cards = [
    { label: "Ventas totales", value: money(totals.sold), href: "/ventas", Icon: ShoppingBag },
    { label: "Ganancia neta estimada", value: money(totals.profit), href: "/ventas", Icon: TrendingUp },
    { label: "Total por cobrar", value: money(totals.due), href: "/ventas?estado=por-cobrar", Icon: HandCoins },
    { label: "Productos con stock bajo", value: String(totals.low), href: "/inventario?stock=bajo", Icon: PackageSearch },
  ];

  return (
    <>
      <PageHeader title="Resumen">
        <Link href="/vender" className="btn-1"><Plus className="size-4" aria-hidden /> Nueva venta</Link>
      </PageHeader>
      <DataGate>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {cards.map(({ label, value, href, Icon }) => (
            <Link key={label} href={href} className="tarjeta flex flex-col p-4 transition-colors hover:border-salvia lg:p-5">
              <Icon className="mb-3 size-5 text-tenue" aria-hidden />
              <span className="mb-2 text-sm leading-snug text-tenue">{label}</span>
              <span className="mt-auto text-[1.0625rem] font-bold tabular-nums tracking-tight sm:text-xl">{value}</span>
            </Link>
          ))}
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-xl font-medium md:text-2xl">Clientes con saldo pendiente</h2>
          {debtors.length === 0 ? <Empty title="Nadie te debe. Todas las ventas están pagadas." /> : (
            <ul className="tarjeta divide-y divide-borde">
              {debtors.map(({ key, list, due }) => (
                <li key={key} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{list[list.length - 1].customer_name}</p>
                    <p className="text-sm text-tenue">
                      <span className="font-bold tabular-nums text-rojo">{money(due)}</span>
                      {list.length > 1 && <span className="whitespace-nowrap"> en {list.length} ventas</span>}
                    </p>
                  </div>
                  <button className="btn-2" onClick={() => setPaying(list)} aria-label={`Registrar abono de ${list[list.length - 1].customer_name}`}>
                    <HandCoins className="size-4" aria-hidden /> Abonar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DataGate>
      {paying && <PaymentModal sales={paying} onClose={() => setPaying(null)} />}
    </>
  );
}
