// Regras de frete, desconto e cupom, usadas no carrinho (cliente) e no servidor.
export type PricingRules = {
  /** taxa da cidade escolhida; null = frete a combinar */
  deliveryFee: number | null;
  freeShippingMin: number;
  discountMin: number;
  discountPercent: number;
};

export type CouponRule = {
  code: string;
  kind: "PERCENT" | "FIXED" | "SHIPPING";
  value: number; // % ou centavos, conforme o tipo; frete grátis não usa
  minSubtotal: number; // centavos; 0 = sem mínimo
};

export type Totals = {
  subtotal: number;
  discount: number;
  /** o desconto aplicado veio do cupom (e não do desconto automático da loja) */
  byCoupon: boolean;
  /** o cupom zerou uma taxa que seria cobrada */
  freeByCoupon: boolean;
  /** frete a combinar: não está no total */
  shippingPending: boolean;
  shipping: number;
  total: number;
  /** quanto falta para frete grátis (0 se já tem ou se não há regra) */
  missingForFreeShipping: number;
  /** quanto falta para o desconto (0 se já tem ou se não há regra) */
  missingForDiscount: number;
};

/** O cupom não soma com o desconto automático: vale o maior dos dois. */
export function computeTotals(subtotal: number, r: PricingRules, coupon?: CouponRule | null): Totals {
  const hasDiscountRule = r.discountPercent > 0 && r.discountMin > 0;
  const auto = hasDiscountRule && subtotal >= r.discountMin ? Math.round((subtotal * r.discountPercent) / 100) : 0;
  const valid = !!coupon && subtotal >= coupon.minSubtotal;
  const cut = !valid || coupon.kind === "SHIPPING" ? 0 : coupon.kind === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  const byCoupon = cut > auto;
  const discount = Math.min(subtotal, Math.max(auto, cut));

  const fee = r.deliveryFee ?? 0;
  const hasFreeRule = fee > 0 && r.freeShippingMin > 0;
  const due = subtotal === 0 || (hasFreeRule && subtotal >= r.freeShippingMin) ? 0 : fee;
  const freeByCoupon = due > 0 && valid && coupon.kind === "SHIPPING";
  const shipping = freeByCoupon ? 0 : due;

  return {
    subtotal,
    discount,
    byCoupon,
    freeByCoupon,
    shippingPending: r.deliveryFee === null,
    shipping,
    total: Math.max(0, subtotal - discount + shipping),
    missingForFreeShipping: hasFreeRule && !freeByCoupon && subtotal < r.freeShippingMin ? r.freeShippingMin - subtotal : 0,
    missingForDiscount: hasDiscountRule && subtotal < r.discountMin ? r.discountMin - subtotal : 0,
  };
}
