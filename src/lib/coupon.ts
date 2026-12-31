import type { Coupon } from "@prisma/client";
import { prisma } from "./db";
import { storeDay } from "./day";
import { money } from "./format";
import type { CouponRule } from "./pricing";

/** "natal 10" → "NATAL10" */
export const couponCode = (v: unknown) => (typeof v === "string" ? v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) : "");

/** Situação do cupom sem olhar a compra; null = valendo. */
export function couponState(c: Coupon): string | null {
  if (!c.active) return "Pausado";
  if (c.expiresOn && c.expiresOn < storeDay()) return "Vencido";
  if (c.maxUses > 0 && c.uses >= c.maxUses) return "Esgotado";
  return null;
}

/** Confere o cupom no banco. Usado ao aplicar no carrinho e de novo ao fechar o pedido. */
export async function findCoupon(raw: unknown, subtotal: number): Promise<{ row: Coupon; rule: CouponRule } | { error: string }> {
  const code = couponCode(raw);
  if (!code) return { error: "Digite o código do cupom." };
  const row = await prisma.coupon.findUnique({ where: { code } });
  if (!row || !row.active) return { error: "Cupom não encontrado. Confira o código." };
  const state = couponState(row);
  if (state) return { error: state === "Vencido" ? "Esse cupom já venceu." : "Esse cupom já atingiu o limite de usos." };
  if (subtotal < row.minSubtotal) return { error: `Esse cupom vale para compras a partir de ${money(row.minSubtotal)}.` };
  return { row, rule: { code, kind: row.kind === "FIXED" || row.kind === "SHIPPING" ? row.kind : "PERCENT", value: row.value, minSubtotal: row.minSubtotal } };
}
