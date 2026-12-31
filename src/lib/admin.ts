import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { SESSION_COOKIE, verifySessionToken } from "./auth";

/** Garante que quem chamou é o admin (use no início de toda server action do painel). */
export async function requireAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) redirect("/admin/login");
}

const OK_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"];
const MAX_BYTES = 5 * 1024 * 1024;

/** Salva imagens enviadas e devolve as URLs públicas (/uploads/...). */
export async function saveUploads(files: File[]): Promise<{ urls: string[]; errors: string[] }> {
  const urls: string[] = [];
  const errors: string[] = [];
  const dir = path.join(process.cwd(), "uploads");
  await mkdir(dir, { recursive: true });

  for (const f of files) {
    if (!f || typeof f === "string" || f.size === 0) continue;
    const ext = path.extname(f.name).toLowerCase() || ".jpg";
    if (!OK_EXT.includes(ext) || !f.type.startsWith("image/")) {
      errors.push(`“${f.name}” não é uma imagem válida (use JPG, PNG ou WEBP).`);
      continue;
    }
    if (f.size > MAX_BYTES) {
      errors.push(`“${f.name}” passa de 5 MB.`);
      continue;
    }
    const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    urls.push(`/uploads/${name}`);
  }
  return { urls, errors };
}
