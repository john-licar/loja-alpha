import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findOrderView } from "@/lib/pedido";
import { myTokens } from "@/lib/compras";
import { PedidoScreen } from "./pedido-screen";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function PedidoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await findOrderView(token);
  if (!view) notFound();
  return <PedidoScreen token={token} first={view} saved={(await myTokens()).includes(token)} />;
}