"use client";

import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { addStock, createProduct, errorText, removeImage, updateProduct, uploadImage } from "@/lib/api";
import { money, parseMoney, parseQty } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useStore } from "./store";
import { Field, FormError, Modal, MoneyInput, ProductImage } from "./ui";

export function ProductModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [name, setName] = useState(product?.name ?? "");
  const [cost, setCost] = useState(product ? String(product.cost) : "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const data = { name: name.trim(), cost: parseMoney(cost), price: parseMoney(price), stock: parseQty(stock) };
    if (!data.name) return setError("Escribe el nombre del producto.");
    if (Number.isNaN(data.cost)) return setError("Revisa el costo: escribe solo números, por ejemplo 850.00.");
    if (Number.isNaN(data.price)) return setError("Revisa el precio de venta: escribe solo números, por ejemplo 1500.00.");
    if (Number.isNaN(data.stock)) return setError("La cantidad en stock debe ser un número entero, por ejemplo 12.");
    setBusy(true);
    setError("");
    let uploaded: string | null = null;
    try {
      if (file) uploaded = await uploadImage(file);
      const image_url = uploaded ?? product?.image_url ?? null;
      if (product) await updateProduct(product, { ...data, image_url });
      else await createProduct({ ...data, image_url });
      if (uploaded && product?.image_url) void removeImage(product.image_url);
      onClose();
      toast(product ? "Producto actualizado" : "Producto creado");
      void refresh();
    } catch (err) {
      if (uploaded) void removeImage(uploaded);
      setError(errorText(err));
      setBusy(false);
      void refresh();
    }
  }

  const c = parseMoney(cost), p = parseMoney(price);

  return (
    <Modal title={product ? "Editar producto" : "Nuevo producto"} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <label className="flex cursor-pointer items-center gap-4 rounded-2xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-bosque">
          {preview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview} alt="Vista previa de la foto" className="size-28 shrink-0 rounded-2xl object-cover" />
            : <ProductImage src={product?.image_url ?? null} sizes="112px" className="size-28 rounded-2xl" />}
          <span className="btn-2"><ImagePlus className="size-4" aria-hidden /> {preview || product?.image_url ? "Cambiar foto" : "Subir foto"}</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
        </label>
        <Field label="Nombre"><input className="campo" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Costo"><MoneyInput value={cost} onChange={(e) => setCost(e.target.value)} /></Field>
          <Field label="Precio de venta"><MoneyInput value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        </div>
        {p >= 0 && c >= 0 && <p className="text-sm text-tenue">Ganancia por unidad: <strong className={p < c ? "text-rojo" : "text-carbon"}>{money(p - c)}</strong></p>}
        <Field label="Cantidad en stock">
          <input className="campo tabular-nums" inputMode="numeric" placeholder="0" value={stock} onChange={(e) => setStock(e.target.value)} autoComplete="off" />
        </Field>
        <FormError>{error}</FormError>
        <button className="btn-1 h-12 w-full" disabled={busy}>{busy ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}</button>
      </form>
    </Modal>
  );
}

/** Cambio rápido de un solo dato: precio o entrada de stock. */
export function QuickModal({ product, kind, onClose }: { product: Product; kind: "price" | "stock"; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [text, setText] = useState(kind === "price" ? String(product.price) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const qty = parseQty(text);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = parseMoney(text);
    if (kind === "price" && Number.isNaN(price)) return setError("Escribe un precio válido, por ejemplo 1500.00.");
    if (kind === "stock" && !(qty > 0)) return setError("Escribe cuántas unidades entraron.");
    setBusy(true);
    try {
      if (kind === "price") await updateProduct(product, { price });
      else await addStock(product.id, qty);
      onClose();
      toast(kind === "price" ? "Precio actualizado" : `Se sumaron ${qty} al stock`);
      void refresh();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={kind === "price" ? "Cambiar precio" : "Sumar stock"} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3">
          <ProductImage src={product.image_url} sizes="56px" className="size-14 rounded-xl" />
          <div className="min-w-0">
            <p className="break-words font-semibold">{product.name}</p>
            <p className="text-sm text-tenue">{kind === "price" ? `Costo: ${money(product.cost)}` : `Stock actual: ${product.stock}`}</p>
          </div>
        </div>
        {kind === "price" ? (
          <Field label="Nuevo precio de venta">
            <MoneyInput autoFocus onFocus={(e) => e.target.select()} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
          </Field>
        ) : (
          <Field label="Unidades que entran" hint={qty > 0 ? `Quedarán ${product.stock + qty} en stock.` : undefined}>
            <input autoFocus className="campo tabular-nums" inputMode="numeric" placeholder="0" autoComplete="off" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} />
          </Field>
        )}
        <FormError>{error}</FormError>
        <button className="btn-1 h-12 w-full" disabled={busy}>{busy ? "Guardando…" : kind === "price" ? "Guardar precio" : "Sumar al stock"}</button>
      </form>
    </Modal>
  );
}
