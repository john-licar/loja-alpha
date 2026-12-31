import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { bump, isBot } from "@/lib/stats";

// Redireciona para o link de afiliado e conta o clique.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const p = Number.isInteger(id)
    ? await prisma.product.findFirst({ where: { id, kind: "AFFILIATE", active: true } })
    : null;

  if (!p?.affiliateUrl || !/^https?:\/\//i.test(p.affiliateUrl)) {
    return NextResponse.redirect(new URL("/busca?tipo=parceiros", req.url));
  }

  // Não conta robôs de busca/preview.
  if (!isBot(req.headers.get("user-agent"))) {
    await prisma.product.update({ where: { id }, data: { clicks: { increment: 1 } } });
    await bump(p.id, "clicks").catch(() => null);
  }

  const res = NextResponse.redirect(p.affiliateUrl, 302);
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
