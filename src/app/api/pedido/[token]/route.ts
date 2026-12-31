import { findOrderView } from "@/lib/pedido";

export const dynamic = "force-dynamic";

/** A tela do pedido consulta aqui de tempos em tempos para mudar sozinha quando a loja confirma. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const v = await findOrderView((await params).token);
  return Response.json(v, { status: v ? 200 : 404, headers: { "Cache-Control": "no-store" } });
}