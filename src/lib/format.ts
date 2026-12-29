const nf = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const money = (n: number) => `${n < 0 ? "-" : ""}RD$ ${nf.format(Math.abs(n))}`;

/** Acepta "1500", "1,500.50" y "1500,50". Devuelve NaN si no es un monto válido. */
export function parseMoney(text: string): number {
  let t = text.replace(/RD\$|\s/gi, "");
  if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replaceAll(",", "");
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? round2(Number(t)) : NaN;
}

export const parseQty = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : NaN);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("es-DO", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });

/** Para buscar sin importar tildes ni mayúsculas. */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
