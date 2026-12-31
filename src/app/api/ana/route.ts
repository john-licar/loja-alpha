import { NextResponse, type NextRequest } from "next/server";
import { answer } from "@/lib/ana";
import type { AnaTurn } from "@/lib/ana-types";
import { PHOTO_URL, TEXT_MAX, type Choice } from "@/lib/options";

export const maxDuration = 120;

// Cada resposta da IA custa dinheiro: limita por visitante e no total da loja.
const WINDOW = 5 * 60_000;
const PER_VISITOR = 20;
const PER_STORE = 200;
const hits = new Map<string, number[]>();

function allowed(key: string, max: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.messages) || !Array.isArray(body?.cart)) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });

  const history: AnaTurn[] = body.messages
    .filter((m: AnaTurn) => (m?.role === "user" || m?.role === "assistant") && typeof m.text === "string" && m.text.trim())
    .slice(-24)
    .map((m: AnaTurn) => ({ role: m.role, text: m.text.trim().slice(0, 1200) }));
  while (history.length && history[0].role !== "user") history.shift();
  if (history[history.length - 1]?.role !== "user") return NextResponse.json({ error: "Escreva uma mensagem." }, { status: 400 });

  const cart = body.cart
    .filter((c: { id: unknown; qty: unknown }) => Number.isInteger(c?.id) && Number.isInteger(c?.qty) && (c.qty as number) > 0)
    .slice(0, 50)
    .map((c: { id: number; qty: number } & Choice) => ({
      id: c.id,
      qty: Math.min(999, c.qty),
      ...(typeof c.color === "string" && c.color ? { color: c.color.slice(0, 30) } : {}),
      ...(typeof c.size === "string" && c.size ? { size: c.size.slice(0, 60) } : {}),
      ...(typeof c.text === "string" && c.text ? { text: c.text.slice(0, TEXT_MAX) } : {}),
      ...(typeof c.font === "string" && c.font ? { font: c.font.slice(0, 20) } : {}),
      ...(typeof c.photo === "string" && PHOTO_URL.test(c.photo) ? { photo: c.photo } : {}),
    }));

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowed(`ip:${ip}`, PER_VISITOR) || !allowed("loja", PER_STORE)) {
    return NextResponse.json({ error: "Recebi muitas mensagens agora. Espere alguns minutos e tente de novo." }, { status: 429 });
  }
  return NextResponse.json(await answer(history, cart));
}
