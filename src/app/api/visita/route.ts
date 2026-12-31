import { type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { bump, isBot } from "@/lib/stats";

// Limite por visitante, só na memória, para ninguém inflar os números.
const WINDOW = 60 * 60_000;
const MAX = 600;
const hits = new Map<string, { n: number; until: number }>();

function allowed(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.until < now) hits.set(ip, { n: 1, until: now + WINDOW });
  else if (++h.n > MAX) return false;
  return true;
}

/** Conta a abertura de um produto ou a ida para o carrinho. Ignora robôs e o próprio lojista. */
export async function POST(req: NextRequest) {
  const done = () => new Response(null, { status: 204 });
  if (req.headers.get("sec-fetch-site") === "cross-site" || isBot(req.headers.get("user-agent"))) return done();
  if (await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value)) return done();
  if (!allowed(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local")) return done();

  let body: { id?: unknown; tipo?: unknown } | null = null;
  try {
    body = JSON.parse((await req.text()).slice(0, 200));
  } catch {}
  const id = body?.id;
  const field = body?.tipo === "view" ? "views" : body?.tipo === "cart" ? "carts" : null;
  if (typeof id !== "number" || !Number.isInteger(id) || !field) return done();
  if (await prisma.product.findFirst({ where: { id, active: true }, select: { id: true } })) {
    await bump(id, field).catch(() => null); // estatística nunca atrapalha a compra
  }
  return done();
}
