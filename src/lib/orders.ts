import { prisma } from "./db";

/** Situações que contam como venda: a loja já confirmou o pedido com o cliente. */
export const SOLD = ["CONFIRMADO", "PRODUCAO", "SAIU", "ENTREGUE"];

/** Produtos com esta quantidade ou menos aparecem no aviso de estoque. */
export const LOW_STOCK = 5;

export function orderItems(json: string): { id?: number; name: string; qty: number; price: number }[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/**
 * Muda a situação do pedido e acerta o estoque:
 * confirmar dá baixa; cancelar (ou voltar para Novo) devolve exatamente o que saiu.
 */
export async function setOrderStatus(id: number, status: string) {
  await prisma.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id } });
    if (!o) return;
    let stockTaken = o.stockTaken;

    if (SOLD.includes(status) && !stockTaken) {
      const want = new Map<number, number>();
      for (const i of orderItems(o.items)) if (i.id) want.set(i.id, (want.get(i.id) ?? 0) + i.qty);
      const taken: Record<string, number> = {};
      for (const [pid, qty] of want) {
        const p = await tx.product.findUnique({ where: { id: pid }, select: { stock: true } });
        if (!p || p.stock === null) continue; // sob encomenda não tem estoque
        taken[pid] = Math.min(p.stock, qty);
        await tx.product.update({ where: { id: pid }, data: { stock: p.stock - taken[pid] } });
      }
      stockTaken = JSON.stringify(taken);
    } else if (!SOLD.includes(status) && stockTaken) {
      for (const [pid, qty] of Object.entries(JSON.parse(stockTaken) as Record<string, number>)) {
        await tx.product.updateMany({ where: { id: Number(pid), stock: { not: null } }, data: { stock: { increment: qty } } });
      }
      stockTaken = "";
    }
    await tx.order.update({ where: { id }, data: { status, stockTaken, ...(status !== o.status ? { history: JSON.stringify([...orderHistory(o.history), { s: status, at: new Date().toISOString() }]) } : {}) } });
  });
}

export function orderHistory(json: string): { s: string; at: string }[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
