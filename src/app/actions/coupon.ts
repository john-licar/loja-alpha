"use server";

import { findCoupon } from "@/lib/coupon";
import type { CouponRule } from "@/lib/pricing";

/** Prévia no carrinho. O pedido confere tudo de novo com os preços do banco. */
export async function checkCoupon(code: string, subtotal: number): Promise<{ rule: CouponRule } | { error: string }> {
  const r = await findCoupon(code, Number(subtotal) || 0);
  return "error" in r ? r : { rule: r.rule };
}
