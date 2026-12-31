import "server-only";
import type { Order, Setting } from "@prisma/client";
import { prisma } from "./db";
import { getSettings } from "./settings";
import { money, onlyDigits, prettyPhone } from "./format";
import { choiceText, coverImage, parseColors, type Choice } from "./options";
import { PICKUP } from "./delivery";
import { isPix, PAY_HOURS, pixPayload, type PixInfo } from "./pix";
import { qrPath } from "./qr";
import { orderHistory, orderItems, SOLD } from "./orders";
import { prettyDay } from "./day";
import { TOKEN } from "./compras";
import { OWN_DELIVERY, type Envio, type PedidoView } from "./pedido-types";

type Item = Choice & { name: string; qty: number; price: number };

function itemsOf(o: Order): Item[] {
  try {
    const v = JSON.parse(o.items);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Endereço público da loja, sem barra no fim; vazio enquanto ela só roda neste computador. */
function publicSite() {
  const site = (process.env.SITE_URL ?? "").replace(/\/$/, "");
  return /^https?:\/\//.test(site) && !/\/\/(localhost|127\.|0\.0\.0\.0)/.test(site) ? site : "";
}

const whatsapp = (s: Setting, text: string) => `https://wa.me/${onlyDigits(s.whatsapp)}?text=${encodeURIComponent(text)}`;

export function orderPix(o: Order, s: Setting): PixInfo | null {
  // Com o frete a combinar o valor ainda não é final, então não há QR Code.
  if (!s.pixKey || o.shippingPending || !isPix(o.payment) || o.total <= 0) return null;
  const payload = pixPayload({ key: s.pixKey, name: s.pixName, city: s.pixCity, cents: o.total, txid: o.code });
  return { payload, total: o.total, qr: qrPath(payload) };
}

/** Link do WhatsApp com o pedido completo, para o cliente enviar à loja. */
export function orderWaUrl(o: Order, s: Setting) {
  const site = publicSite();
  const lines = itemsOf(o).flatMap((l) => [
    `${l.qty}x ${l.name}: ${money(l.price * l.qty)}`,
    ...(choiceText(l) ? [`   ${choiceText(l)}`] : []),
    // O link da foto só serve no WhatsApp quando a loja já tem endereço público.
    ...(l.photo ? [`   Foto do cliente: ${site ? site + l.photo : "enviada pelo site, veja no painel"}`] : []),
  ]);
  const pickup = o.delivery === PICKUP;
  return whatsapp(
    s,
    [
      `*Novo pedido #${o.code}* · ${s.storeName}`,
      "",
      "*Itens*",
      ...lines,
      "",
      `Subtotal: ${money(o.subtotal)}`,
      ...(o.discount ? [`Desconto: -${money(o.discount)}`] : []),
      ...(o.couponCode ? [`Cupom: ${o.couponCode}`] : []),
      pickup ? "Retirada na loja: sem taxa" : `Entrega: ${o.shippingPending ? "a combinar" : o.shipping ? money(o.shipping) : "Grátis"}`,
      o.shippingPending ? `*Total sem a entrega: ${money(o.total)}*` : `*Total: ${money(o.total)}*`,
      "",
      `*Nome:* ${o.customerName}`,
      `*WhatsApp:* ${prettyPhone(o.phone)}`,
      pickup ? "*Vou retirar na loja*" : `*Endereço:* ${o.address}, ${o.neighborhood}, ${o.city}`,
      ...(o.reference ? [`*Referência:* ${o.reference}`] : []),
      `*Pagamento:* ${o.payment}${s.pixKey && isPix(o.payment) && !o.shippingPending ? " pelo site. Envio o comprovante aqui." : ""}`,
      ...(o.notes ? [`*Observações:* ${o.notes}`] : []),
      ...(site && o.token ? ["", `Acompanhar: ${site}/pedido/${o.token}`] : []),
    ].join("\n"),
  );
}

/** O campo de rastreio aceita o código ou o link que a transportadora mandou. */
export function shipInfo(o: Order): Envio {
  const link = /^https?:\/\/\S+$/i.test(o.tracking);
  const own = !o.carrier || o.carrier === OWN_DELIVERY;
  return {
    due: o.dueDay ? prettyDay(o.dueDay) : "",
    carrier: o.carrier,
    code: link ? "" : o.tracking,
    url: link ? o.tracking : o.tracking && !own && o.carrier === "Correios" ? "https://rastreamento.correios.com.br/" : "",
  };
}

const dayMonth = (d: Date | string | null | undefined) => (d ? new Date(d).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit" }) : "");

/** O que a tela do pedido mostra. Quem tem o link vê isto: sem telefone nem endereço depois de pago. */
export function orderView(o: Order, s: Setting): PedidoView {
  const sold = SOLD.includes(o.status) || o.paid;
  const state =
    o.status === "CANCELADO" ? "cancelado"
    : o.status === "ENTREGUE" ? "entregue"
    : o.status === "SAIU" ? "saiu"
    : o.status === "PRODUCAO" ? "producao"
    : sold ? "confirmado"
    : o.shippingPending ? "frete"
    : !isPix(o.payment) ? "combinar"
    : o.claimedAt ? "conferindo"
    : "pagar";
  const open = !sold && state !== "cancelado";
  const history = orderHistory(o.history);
  const when = (s: string) => dayMonth(history.findLast((h) => h.s === s)?.at);
  const deadline = new Date(o.createdAt.getTime() + PAY_HOURS * 3600_000);
  return {
    code: o.code,
    createdOn: o.createdAt.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }),
    days: [dayMonth(o.createdAt), dayMonth(o.paidAt) || when("CONFIRMADO"), when("PRODUCAO"), when("SAIU"), when("ENTREGUE")],
    envio: shipInfo(o),
    state,
    paid: o.paid,
    pickup: o.delivery === PICKUP,
    city: o.city,
    payment: o.payment,
    leadTime: s.leadTime,
    items: itemsOf(o).map((l) => ({ qty: l.qty, name: l.name, detail: choiceText(l), total: l.price * l.qty })),
    subtotal: o.subtotal,
    discount: o.discount,
    shipping: o.shipping,
    shippingPending: o.shippingPending,
    total: o.total,
    pix: open ? orderPix(o, s) : null,
    late: state === "pagar" && Date.now() > deadline.getTime(),
    deadline: deadline.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às"),
    waUrl: open ? orderWaUrl(o, s) : whatsapp(s, `Olá! Quero falar sobre o pedido #${o.code}.`),
  };
}

export async function findOrderView(token: string): Promise<PedidoView | null> {
  if (!TOKEN.test(token)) return null;
  const [o, s] = await Promise.all([prisma.order.findFirst({ where: { token } }), getSettings()]);
  return o ? orderView(o, s) : null;
}

/** Pedidos de "Minhas compras", do mais novo para o mais antigo, com a foto do primeiro produto. */
export async function findOrderViews(tokens: string[]) {
  if (!tokens.length) return [];
  const [orders, s] = await Promise.all([prisma.order.findMany({ where: { token: { in: tokens } }, orderBy: { createdAt: "desc" } }), getSettings()]);
  const firsts = orders.map((o) => orderItems(o.items)[0] as (Choice & { id?: number }) | undefined);
  const products = await prisma.product.findMany({ where: { id: { in: firsts.flatMap((f) => (f?.id ? [f.id] : [])) } } });
  return orders.map((o, n) => {
    const p = products.find((x) => x.id === firsts[n]?.id);
    const image = p ? parseColors(p.colors).find((c) => c.name === firsts[n]?.color)?.image || coverImage(p) : null;
    return { token: o.token, view: orderView(o, s), image };
  });
}