"use server";

import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { onlyDigits } from "@/lib/format";
import { findCoupon } from "@/lib/coupon";
import { computeTotals } from "@/lib/pricing";
import { cityList, findCity, PICKUP } from "@/lib/delivery";
import type { PixInfo } from "@/lib/pix";
import { orderPix, orderWaUrl } from "@/lib/pedido";
import { addToken } from "@/lib/compras";
import { checkChoice, type Choice } from "@/lib/options";

export type OrderInput = {
  items: ({ id: number; qty: number } & Choice)[];
  /** ENTREGA ou RETIRADA (na loja, sem taxa) */
  delivery: string;
  customerName: string;
  phone: string;
  address: string;
  neighborhood: string;
  city: string;
  reference: string;
  payment: string;
  notes: string;
  coupon?: string;
};

export type OrderResult =
  | { ok: true; code: string; /** tela do pedido, onde o cliente paga e acompanha */ url: string; waUrl: string; pix: PixInfo | null }
  | { ok: false; error: string; fields?: Partial<Record<keyof OrderInput, string>> };

function code() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export async function createOrder(input: OrderInput): Promise<OrderResult> {
  const fields: Partial<Record<keyof OrderInput, string>> = {};
  const name = input.customerName?.trim() ?? "";
  const phone = onlyDigits(input.phone ?? "");
  if (name.length < 2) fields.customerName = "Informe seu nome.";
  if (phone.length < 10 || phone.length > 13) fields.phone = "Informe um WhatsApp com DDD, ex.: (98) 98579-3545.";
  const pickup = input.delivery === PICKUP;
  const place = (v: string | undefined, max: number) => (pickup ? "" : (v ?? "").trim().slice(0, max));
  const address = place(input.address, 200);
  const neighborhood = place(input.neighborhood, 100);
  const reference = place(input.reference, 200);
  let city = place(input.city, 80);
  if (!pickup) {
    if (address.length < 4) fields.address = "Informe rua e número.";
    if (neighborhood.length < 2) fields.neighborhood = "Informe o bairro.";
    if (city.length < 2) fields.city = "Informe a cidade.";
  }
  if (!input.payment) fields.payment = "Escolha a forma de pagamento.";
  if (Object.keys(fields).length) return { ok: false, error: "Confira os campos destacados.", fields };

  const ids = [...new Set((input.items ?? []).map((i) => i.id))];
  if (!ids.length) return { ok: false, error: "Seu carrinho está vazio." };

  const s = await getSettings();
  if (pickup && !s.pickup) return { ok: false, error: "A retirada na loja não está disponível no momento. Escolha a entrega." };
  // A taxa vem do cadastro da loja, nunca do navegador.
  const known = pickup ? undefined : findCity(cityList(s), city);
  if (!pickup && !known && !s.otherCities) return { ok: false, error: "Ainda não entregamos nessa cidade.", fields: { city: "Escolha uma das cidades atendidas." } };
  if (known) city = known.name;
  const fee = pickup ? 0 : (known?.fee ?? null);
  // Uma página aberta há tempo pode mandar uma forma de pagamento que a loja não aceita mais.
  if (!s.paymentMethods.split(",").some((p) => p.trim() === input.payment)) {
    return { ok: false, error: "Essa forma de pagamento não está mais disponível. Atualize a página e tente de novo." };
  }

  // Preços SEMPRE do banco, nunca do navegador.
  const products = await prisma.product.findMany({ where: { id: { in: ids }, active: true, kind: "OWN" } });
  const lines: ({ id: number; name: string; price: number; qty: number; stock: number | null } & Choice)[] = [];
  for (const i of input.items) {
    const p = products.find((x) => x.id === i.id);
    if (!p) continue;
    const text = (v: unknown) => (typeof v === "string" ? v : undefined);
    const checked = checkChoice(p, { color: text(i.color), size: text(i.size), text: text(i.text), font: text(i.font), photo: text(i.photo) });
    if ("error" in checked) return { ok: false, error: `${checked.error} Remova o item do carrinho e adicione de novo pela página do produto.` };
    const qty = Math.max(1, Math.min(999, Math.floor(i.qty)));
    lines.push({ id: p.id, name: p.name, price: p.price, qty, stock: p.stock, ...checked.choice });
  }

  if (!lines.length) return { ok: false, error: "Os produtos do carrinho não estão mais disponíveis." };
  // O estoque é do produto: soma as linhas da mesma caneca em cores diferentes.
  const missing = lines.find((l) => l.stock !== null && lines.reduce((a, x) => a + (x.id === l.id ? x.qty : 0), 0) > l.stock);
  if (missing) {
    return {
      ok: false,
      error: missing.stock === 0 ? `“${missing.name}” esgotou.` : `Só temos ${missing.stock} unidade(s) de “${missing.name}”. Ajuste a quantidade.`,
    };
  }

  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const found = input.coupon ? await findCoupon(input.coupon, subtotal) : null;
  if (found && "error" in found) return { ok: false, error: `${found.error} Remova o cupom para continuar sem ele.` };
  const t = computeTotals(subtotal, { deliveryFee: fee, freeShippingMin: s.freeShippingMin, discountMin: s.discountMin, discountPercent: s.discountPercent }, found?.rule);
  // Só gasta o cupom quando é ele que dá o desconto (o automático da loja pode ser maior).
  const coupon = t.byCoupon || t.freeByCoupon ? found!.row : null;
  if (coupon) {
    const { count } = await prisma.coupon.updateMany({
      where: { id: coupon.id, active: true, ...(coupon.maxUses > 0 ? { uses: { lt: coupon.maxUses } } : {}) },
      data: { uses: { increment: 1 } },
    });
    if (!count) return { ok: false, error: "Esse cupom acabou de atingir o limite de usos. Remova o cupom para continuar sem ele." };
  }

  let orderCode = code();
  for (let i = 0; i < 5 && (await prisma.order.findUnique({ where: { code: orderCode } })); i++) orderCode = code();

  const order = await prisma.order.create({
    data: {
      token: randomBytes(16).toString("base64url"),
      code: orderCode,
      customerName: name,
      phone,
      delivery: pickup ? PICKUP : "ENTREGA",
      address,
      neighborhood,
      city,
      reference,
      payment: input.payment,
      notes: (input.notes ?? "").trim(),
      items: JSON.stringify(lines.map(({ stock, ...l }) => l)),
      subtotal: t.subtotal,
      discount: t.discount,
      couponCode: coupon?.code ?? "",
      shipping: t.shipping,
      shippingPending: t.shippingPending,
      total: t.total,
    },
  });

  await addToken(order.token); // aparece em Minhas compras
  return { ok: true, code: orderCode, url: `/pedido/${order.token}`, waUrl: orderWaUrl(order, s), pix: orderPix(order, s) };
}
