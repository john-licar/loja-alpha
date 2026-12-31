const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Centavos → "R$ 34,90" */
export function money(cents: number): string {
  return brl.format(cents / 100);
}

/** "34,90" | "34.90" | "R$ 1.234,56" → centavos */
export function parseMoney(input: string | null | undefined): number | null {
  if (!input) return null;
  let s = String(input).replace(/[^\d,.-]/g, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

/** Centavos → "34,90" (para campos de formulário) */
export function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function discountPercent(price: number, compare: number | null | undefined): number | null {
  if (!compare || compare <= price) return null;
  return Math.round((1 - price / compare) * 100);
}

export function parseImages(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : [];
  } catch {
    return [];
  }
}

export function onlyDigits(s: string): string {
  return s.replace(/\D/g, "");
}

/** "5598985793545" → "(98) 98579-3545" */
export function prettyPhone(raw: string): string {
  let d = onlyDigits(raw);
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return raw;
}

export const STORES: Record<string, string> = {
  AMAZON: "Amazon",
  MERCADO_LIVRE: "Mercado Livre",
  SHOPEE: "Shopee",
  OUTRO: "Loja parceira",
};

export function storeLabel(code: string | null | undefined): string {
  return STORES[code ?? "OUTRO"] ?? "Loja parceira";
}

/** Texto do botão de afiliado: "Ver na Amazon" / "Ver oferta" */
export function offerLabel(code: string | null | undefined): string {
  if (!code || code === "OUTRO" || !STORES[code]) return "Ver oferta";
  return `Ver ${code === "SHOPEE" ? "na" : "no"} ${STORES[code]}`.replace("no Amazon", "na Amazon");
}

/** Produtos de demonstração do cadastro inicial (somem ao editar a descrição). */
export function isSample(description: string): boolean {
  return description.includes("Produto de exemplo");
}

export const ORDER_STATUS: Record<string, string> = {
  NOVO: "Novo",
  CONFIRMADO: "Confirmado",
  PRODUCAO: "Em produção",
  SAIU: "Enviado ou em entrega",
  ENTREGUE: "Entregue",
  CANCELADO: "Cancelado",
};
