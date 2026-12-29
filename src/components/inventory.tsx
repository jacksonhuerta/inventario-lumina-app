"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PackagePlus, Pencil, Plus, Tag } from "lucide-react";
import { money, normalize } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductModal, QuickModal } from "./product-modal";
import { useStore } from "./store";
import { Chips, DataGate, Empty, PageHeader, ProductImage, SearchInput, StockBadge } from "./ui";

type Open = { kind: "new" } | { kind: "edit" | "price" | "stock"; product: Product };

export function Inventory() {
  const { products } = useStore();
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "low">(params.get("stock") === "bajo" ? "low" : "all");
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  const list = useMemo(() => {
    const q = normalize(query);
    return products.filter((p) => normalize(p.name).includes(q) && (filter === "all" || p.stock <= 3));
  }, [products, query, filter]);

  return (
    <>
      <PageHeader title="Inventario">
        <button className="btn-1" onClick={() => setOpen({ kind: "new" })}><Plus className="size-4" aria-hidden /> Nuevo producto</button>
      </PageHeader>
      <DataGate>
        {products.length === 0 ? (
          <Empty title="Todavía no hay productos."><button className="btn-1" onClick={() => setOpen({ kind: "new" })}>Crear el primero</button></Empty>
        ) : (
          <>
            <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
              <SearchInput label="Buscar producto" value={query} onChange={setQuery} />
              <Chips label="Filtrar por stock" value={filter} onChange={setFilter}
                options={[{ value: "all", label: "Todos" }, { value: "low", label: "Stock bajo" }]} />
            </div>
            {list.length === 0 && <Empty title="Ningún producto coincide con la búsqueda." />}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => <Card key={p.id} product={p} onOpen={setOpen} />)}
            </ul>
          </>
        )}
      </DataGate>
      {(open?.kind === "new" || open?.kind === "edit") && <ProductModal product={open.kind === "edit" ? open.product : null} onClose={close} />}
      {(open?.kind === "price" || open?.kind === "stock") && <QuickModal kind={open.kind} product={open.product} onClose={close} />}
    </>
  );
}

function Card({ product: p, onOpen }: { product: Product; onOpen: (o: Open) => void }) {
  const margin = p.price - p.cost;
  // Margen sobre el precio de venta.
  const pct = p.price > 0 ? (margin / p.price) * 100 : 0;
  const action = "flex min-h-12 items-center justify-center gap-1.5 text-sm font-semibold text-bosque hover:bg-salvia-claro focus-visible:-outline-offset-2";
  return (
    <li className="tarjeta flex flex-col overflow-hidden">
      <div className="flex flex-1 gap-4 p-4">
        <ProductImage src={p.image_url} sizes="96px" className="size-24 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="mb-2 line-clamp-2 break-words font-semibold leading-snug">{p.name}</p>
          <StockBadge stock={p.stock} />
          <p className="mt-2 text-lg font-bold tabular-nums">{money(p.price)}</p>
        </div>
      </div>
      <dl className="mx-4 mb-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-tenue">Costo</dt><dd className="font-semibold tabular-nums">{money(p.cost)}</dd></div>
        <div><dt className="text-tenue">Margen</dt>
          <dd className={`font-semibold tabular-nums ${margin < 0 ? "text-rojo" : "text-verde"}`}>{money(margin)} <span className="whitespace-nowrap">({pct.toFixed(0)}%)</span></dd></div>
      </dl>
      <div className="grid grid-cols-3 divide-x divide-borde border-t border-borde">
        <button className={action} onClick={() => onOpen({ kind: "price", product: p })} aria-label={`Cambiar precio de ${p.name}`}><Tag className="size-4" aria-hidden /> Precio</button>
        <button className={action} onClick={() => onOpen({ kind: "stock", product: p })} aria-label={`Sumar stock a ${p.name}`}><PackagePlus className="size-4" aria-hidden /> Stock</button>
        <button className={action} onClick={() => onOpen({ kind: "edit", product: p })} aria-label={`Editar ${p.name}`}><Pencil className="size-4" aria-hidden /> Editar</button>
      </div>
    </li>
  );
}
