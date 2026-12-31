import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import type { PhotoResult } from "@/lib/options";

const MAX_BYTES = 6 * 1024 * 1024;

// Qualquer visitante pode enviar foto: limita por pessoa e no total da loja.
const WINDOW = 60 * 60_000;
const PER_VISITOR = 20;
const PER_STORE = 300;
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

/** Tipo pelo conteúdo do arquivo, não pelo nome que o navegador informou. */
function imageType(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Foto que o cliente quer no produto personalizado. O nome aleatório impede adivinhar o endereço. */
export async function POST(req: NextRequest) {
  const reply = (r: PhotoResult, status = 200) => NextResponse.json(r, { status });
  const refuse = (error: string, status = 400) => reply({ ok: false, error }, status);
  // Só aceita envio feito pela própria loja, e recusa arquivo grande antes de ler.
  if (req.headers.get("sec-fetch-site") === "cross-site") return refuse("Envie a foto pela página do produto.", 403);
  if (Number(req.headers.get("content-length")) > MAX_BYTES + 100_000) return refuse("A foto passa de 6 MB. Escolha uma menor.", 413);

  const f = (await req.formData().catch(() => null))?.get("photo");
  if (!(f instanceof File) || f.size === 0) return refuse("Escolha uma foto.");
  if (f.size > MAX_BYTES) return refuse("A foto passa de 6 MB. Escolha uma menor.", 413);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowed(`ip:${ip}`, PER_VISITOR) || !allowed("loja", PER_STORE)) {
    return refuse("Muitas fotos enviadas agora. Envie a sua pelo WhatsApp depois de fechar o pedido.", 429);
  }

  const data = Buffer.from(await f.arrayBuffer());
  const type = imageType(data);
  if (!type) return refuse("Esse arquivo não é uma foto JPG, PNG ou WEBP.", 415);

  const dir = path.join(process.cwd(), "uploads");
  await mkdir(dir, { recursive: true });
  const name = `cliente-${randomUUID()}.${type}`;
  await writeFile(path.join(dir, name), data);
  return reply({ ok: true, url: `/uploads/${name}` });
}
