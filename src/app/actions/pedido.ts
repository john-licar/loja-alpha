"use server";

import { prisma } from "@/lib/db";
import { findOrderView } from "@/lib/pedido";
import { addToken, myTokens } from "@/lib/compras";
import type { PedidoView } from "@/lib/pedido-types";

/** Guarda o pedido em "Minhas compras" deste navegador (quem abriu o link em outro aparelho, por exemplo). */
export async function rememberOrder(token: string) {
  if ((await myTokens()).includes(String(token)) || !(await findOrderView(String(token)))) return;
  await addToken(String(token));
}

/** O cliente avisa que pagou. É só um aviso: quem confirma é a loja, no painel. */
export async function claimPaid(token: string): Promise<PedidoView | null> {
  const v = await findOrderView(String(token));
  if (v?.state !== "pagar") return v;
  await prisma.order.updateMany({ where: { token, paid: false, status: "NOVO", claimedAt: null }, data: { claimedAt: new Date() } });
  return findOrderView(token);
}