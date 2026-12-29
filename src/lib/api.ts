import { supabase, BUCKET } from "./supabase";
import { round2 } from "./format";
import type { CartLine, Id, Product, Sale } from "./types";

const PAGE = 1000;

function check(error: { message: string } | null, action: string) {
  if (error) throw new Error(`${action}: ${error.message}`);
}

const toProduct = (p: Product): Product => ({
  ...p, cost: Number(p.cost), price: Number(p.price), stock: Number(p.stock),
});

const toSale = (s: Sale): Sale => ({
  ...s,
  total_amount: Number(s.total_amount),
  amount_paid: Number(s.amount_paid),
  balance_due: Number(s.balance_due),
  sale_items: (s.sale_items ?? []).map((i) => ({
    ...i,
    quantity: Number(i.quantity),
    unit_cost: Number(i.unit_cost),
    unit_price: Number(i.unit_price),
    subtotal: Number(i.subtotal),
  })),
});

/* Supabase devuelve máximo 1000 filas por consulta, así que se pide por páginas. */
export async function fetchProducts(): Promise<Product[]> {
  const all: Product[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("products").select("*").order("name").order("id").range(from, from + PAGE - 1);
    check(error, "No se pudo cargar el inventario");
    all.push(...((data ?? []) as Product[]).map(toProduct));
    if ((data?.length ?? 0) < PAGE) return all;
  }
}

export async function fetchSales(): Promise<Sale[]> {
  const all: Sale[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("sales").select("*, sale_items(*)")
      .order("created_at", { ascending: false }).order("id").range(from, from + PAGE - 1);
    check(error, "No se pudieron cargar las ventas");
    all.push(...((data ?? []) as Sale[]).map(toSale));
    if ((data?.length ?? 0) < PAGE) return all;
  }
}

/* ---------- Productos ---------- */

export type ProductInput = Pick<Product, "name" | "cost" | "price" | "stock" | "image_url">;

export async function createProduct(input: ProductInput) {
  const { error } = await supabase.from("products").insert(input);
  check(error, "No se pudo crear el producto");
}

/**
 * El stock solo se envía si cambió, y solo se aplica si nadie lo movió mientras
 * tanto (por ejemplo, una venta hecha desde otro teléfono).
 */
export async function updateProduct(original: Product, changes: Partial<ProductInput>) {
  const patch = { ...changes };
  if (patch.stock === original.stock) delete patch.stock;
  let query = supabase.from("products").update(patch).eq("id", original.id);
  if (patch.stock !== undefined) query = query.eq("stock", original.stock);
  const { data, error } = await query.select("id");
  check(error, "No se pudo guardar el producto");
  if (!data?.length) {
    throw new Error("El stock cambió mientras editabas. Cierra, revisa la cantidad e intenta de nuevo.");
  }
}

export async function addStock(id: Id, amount: number) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.from("products").select("stock").eq("id", id).single();
    check(error, "No se pudo leer el stock");
    const current = Number(data!.stock);
    const res = await supabase
      .from("products").update({ stock: current + amount }).eq("id", id).eq("stock", current).select("id");
    check(res.error, "No se pudo sumar el stock");
    if (res.data?.length) return;
  }
  throw new Error("El stock está cambiando en este momento. Intenta de nuevo.");
}

/* ---------- Fotos ---------- */

/** Reduce la foto a 1200 px para que suba y cargue rápido desde el celular. */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No se pudo leer esa foto. Prueba con una en formato JPG, PNG o WebP.");
  }
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo procesar la foto."))), "image/jpeg", 0.85),
  );
}

export async function uploadImage(file: File): Promise<string> {
  const blob = await shrink(file);
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  check(error, "No se pudo subir la foto");
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Limpieza de fotos que ya no se usan. Si falla no afecta al usuario. */
export async function removeImage(url: string | null) {
  const path = url?.split(`/object/public/${BUCKET}/`)[1];
  if (path) await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)]).catch(() => {});
}

/* ---------- Ventas ---------- */

export async function createSale(input: {
  customer: string; notes: string; lines: CartLine[]; expectedTotal: number; paid: number;
}): Promise<void> {
  const { data, error } = await supabase
    .from("products").select("*").in("id", input.lines.map((l) => l.productId));
  check(error, "No se pudo verificar el stock");
  const fresh = new Map(((data ?? []) as Product[]).map((p) => [p.id, toProduct(p)]));

  const items = input.lines.map((l) => {
    const p = fresh.get(l.productId);
    if (!p) throw new Error("Uno de los productos ya no existe en el inventario.");
    if (p.stock < l.quantity) throw new Error(`Solo quedan ${p.stock} de "${p.name}". Ajusta la cantidad.`);
    return {
      product_id: p.id, product_name: p.name, quantity: l.quantity, unit_cost: p.cost, unit_price: p.price,
    };
  });
  const total = round2(items.reduce((t, i) => t + i.quantity * i.unit_price, 0));
  if (total !== input.expectedTotal) {
    throw new Error("El precio de un producto cambió. Revisa el nuevo total antes de confirmar.");
  }

  const sale = await supabase
    .from("sales")
    .insert({
      customer_name: input.customer, notes: input.notes || null, total_amount: total, amount_paid: input.paid,
    })
    .select("id").single();
  check(sale.error, "No se pudo registrar la venta");

  // Los triggers de Supabase descuentan el stock al insertar estas filas.
  const res = await supabase.from("sale_items").insert(items.map((i) => ({ ...i, sale_id: sale.data!.id })));
  if (res.error) {
    // Sin productos la venta no sirve: se deshace para no dejar una deuda falsa.
    const undo = await supabase.from("sales").delete().eq("id", sale.data!.id);
    throw new Error(
      undo.error
        ? `La venta quedó sin productos. Elimínala en "Ventas" y regístrala de nuevo: ${res.error.message}`
        : `No se pudo registrar la venta: ${res.error.message}`,
    );
  }
}

export async function addPayment(sale: Sale, amount: number) {
  const { data, error } = await supabase
    .from("sales")
    .update({ amount_paid: round2(sale.amount_paid + amount) })
    .eq("id", sale.id).eq("amount_paid", sale.amount_paid).select("id");
  check(error, "No se pudo registrar el abono");
  if (!data?.length) throw new Error("Esta venta cambió hace un momento. Cierra y revisa el saldo antes de abonar.");
}

export async function deleteSale(id: Id) {
  // Los triggers de Supabase restauran el stock.
  const { error } = await supabase.from("sales").delete().eq("id", id);
  check(error, "No se pudo eliminar la venta");
}

export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Algo salió mal. Revisa tu conexión e intenta de nuevo.";
