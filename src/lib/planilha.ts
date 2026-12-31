import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Prisma, Product } from "@prisma/client";
import { prisma } from "./db";
import { money, parseImages, parseMoney, slugify } from "./format";
import { parseCsv, plain, storeCategory, tidyBrand, tidyName } from "./planilha-texto";

/**
 * Puxa os produtos da aba PRODUTOS da planilha da gráfica. A planilha manda em preço, estoque e no que está à venda.
 * Só lê: nada é gravado na planilha. Nada é apagado da loja: o que sai de lá fica oculto.
 */
const EVERY = 5 * 60_000;

type Row = { key: string; code: string; name: string; price: number; stock: number | null; cat: string; brand: string; unit: string; img: string; on: boolean };
/** O que a planilha dizia na última leitura; só o que mudou lá é aplicado aqui. */
type Seen = { name: string; cat: string; brand: string; unit: string; img: string; stock?: number | null };
export type SheetReport = { total: number; visible: number; warnings: string[] };
export type SheetChange = { at: string; text: string };

const json = <T,>(s: string, fallback: T): T => {
  try {
    return (JSON.parse(s) as T) ?? fallback;
  } catch {
    return fallback;
  }
};
export const sheetReport = (s: string) => json<SheetReport>(s, { total: 0, visible: 0, warnings: [] });
export const sheetChanges = (s: string) => json<SheetChange[]>(s, []);

class SheetError extends Error {}

async function readSheet(docId: string, gid: string): Promise<{ rows: Row[]; warnings: string[] }> {
  let text: string;
  try {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(docId)}/export?format=csv&gid=${encodeURIComponent(gid)}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (!r.ok || !r.headers.get("content-type")?.includes("text/csv")) throw new SheetError("Não consegui abrir a aba PRODUTOS. Veja se a planilha continua liberada para quem tem o link e se a aba não foi apagada.");
    text = await r.text();
  } catch (e) {
    if (e instanceof SheetError) throw e;
    throw new SheetError("O Google não respondeu. Veja se a internet está funcionando.");
  }
  const [head = [], ...body] = parseCsv(text);
  const cols = head.map(plain);
  const at = (n: string) => cols.indexOf(n);
  const missing = ["ID", "DESCRICAO", "PRECO", "ESTOQUE", "CATEGORIA"].filter((c) => at(c) < 0);
  if (missing.length) throw new SheetError(`A aba PRODUTOS está sem a coluna ${missing.join(", ")}. Os nomes das colunas não podem mudar.`);

  const rows: Row[] = [];
  const warnings: string[] = [];
  for (const line of body) {
    const get = (n: string) => (at(n) < 0 ? "" : (line[at(n)] ?? "").trim());
    const code = get("ID");
    const name = get("DESCRICAO").replace(/\s+/g, " ");
    if (!code && !name) continue;
    if (!code || !name) {
      warnings.push(`${name || `Código ${code}`}: falta ${code ? "a descrição" : "o ID"} na planilha.`);
      continue;
    }
    const same = rows.filter((r) => r.code === code);
    if (same.some((r) => plain(r.name) === plain(name))) {
      warnings.push(`${name}: o código ${code} está repetido em duas linhas iguais. Vale a primeira.`);
      continue;
    }
    if (same.length) warnings.push(`${name}: usa o código ${code}, que já é de ${same[0].name}. Os dois entraram; troque o código de um.`);
    const price = parseMoney(get("PRECO")) ?? 0;
    const rawStock = get("ESTOQUE");
    const n = Number(rawStock.replace(/\./g, "").replace(",", "."));
    if (rawStock && !Number.isFinite(n)) warnings.push(`${name}: o estoque “${rawStock.slice(0, 20)}” não é um número. Ficou como esgotado.`);
    const on = !["NAO", "N", "INATIVO"].includes(plain(get("ATIVO")));
    if (on && price <= 0) warnings.push(`${name}: está sem preço, por isso não aparece na loja.`);
    rows.push({
      key: same.length ? `${code}|${slugify(name)}` : code,
      code,
      name,
      price: Math.max(0, price),
      stock: rawStock === "" ? null : Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0,
      cat: get("CATEGORIA"),
      brand: get("MARCA"),
      unit: plain(get("UNIDADE")),
      img: /google(usercontent)?\.com\//.test(get("FONTE")) ? (/[-\w]{25,}/.exec(get("FONTE"))?.[0] ?? "") : "",
      on: on && price > 0,
    });
  }
  return { rows, warnings };
}

/** Baixa a foto do Google Drive, deixa quadrada e guarda em /uploads. */
async function savePhoto(id: string, key: string): Promise<string | null> {
  try {
    const r = await fetch(`https://drive.google.com/thumbnail?id=${id}&sz=w1000`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!r.ok || !r.headers.get("content-type")?.startsWith("image/")) return null;
    const { default: sharp } = await import("sharp");
    const img = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize(900, 900, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).webp({ quality: 82 }).toBuffer();
    const name = `plan-${slugify(key).slice(0, 40)}-${id.slice(-8).replace(/[^a-z0-9]/gi, "")}.webp`;
    const dir = path.join(process.cwd(), "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), img);
    return `/uploads/${name}`;
  } catch {
    return null;
  }
}

const describe = (r: { brand: string; unit: string }) => `${r.brand.trim() ? `Marca: ${tidyBrand(r.brand)}. ` : ""}${r.unit === "UN" || !r.unit ? "Vendido por unidade." : ""}`.trim();
const stockText = (n: number | null) => (n === null ? "sob encomenda" : `${n} un.`);

async function run(docId: string, gid: string): Promise<{ report: SheetReport; changes: string[] }> {
  const { rows, warnings } = await readSheet(docId, gid);
  const linked = await prisma.product.findMany({ where: { sheetKey: { not: null } } });
  const alive = linked.filter((p) => !p.sheetOff).length;
  if (!rows.length || rows.length < alive / 2) throw new SheetError(`A planilha veio com só ${rows.length} produtos, e a loja tem ${alive} vindos dela. Não mudei nada, para não esvaziar a loja por engano.`);

  // Liga cada linha ao produto: primeiro código e nome iguais, depois só o nome (o código mudou), depois só o código (o nome mudou).
  const seen = new Map(linked.map((p) => [p.id, json<Seen>(p.sheetSeen, { name: "", cat: "", brand: "", unit: "", img: "" })]));
  const pair = new Map<Row, Product>();
  const free = new Set(linked);
  const named = (p: Product, r: Row) => plain(seen.get(p.id)!.name) === plain(r.name);
  for (const same of [(p: Product, r: Row) => p.sheetKey === r.key && named(p, r), named, (p: Product, r: Row) => p.sheetKey === r.key]) {
    for (const r of rows) {
      if (pair.has(r)) continue;
      const p = [...free].find((x) => same(x, r));
      if (p) { pair.set(r, p); free.delete(p); }
    }
  }

  // Fotos novas, fora da transação e poucas por vez.
  const photos = new Map<Row, string>();
  const queue = rows.filter((r) => r.img && r.on && r.img !== (pair.has(r) ? seen.get(pair.get(r)!.id)!.img : ""));
  await Promise.all([0, 1, 2].map(async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const url = await savePhoto(r.img, r.key);
      if (url) photos.set(r, url);
      else warnings.push(`${r.name}: não consegui baixar a foto. Tento de novo na próxima leitura.`);
    }
  }));

  const changes: string[] = [];
  await prisma.$transaction(async (tx) => {
    const cats = new Map((await tx.category.findMany()).map((c) => [c.slug, c.id]));
    let position = ((await tx.category.aggregate({ _max: { position: true } }))._max.position ?? 0) + 1;
    const category = async (raw: string) => {
      const name = storeCategory(raw), slug = slugify(name);
      if (!slug) return null;
      if (!cats.has(slug)) {
        cats.set(slug, (await tx.category.create({ data: { name, slug, position: position++ } })).id);
        changes.push(`Categoria nova: ${name}`);
      }
      return cats.get(slug)!;
    };

    // Solta os códigos que trocam de dono antes de gravar os novos.
    const keys = new Set(rows.map((r) => r.key));
    for (const [r, p] of pair) if (p.sheetKey !== r.key) await tx.product.update({ where: { id: p.id }, data: { sheetKey: null, updatedAt: p.updatedAt } });
    for (const p of free) {
      const data: Prisma.ProductUpdateInput = {};
      if (p.active) { data.active = false; data.sheetOff = true; changes.push(`Saiu da planilha e ficou oculto: ${p.name}`); }
      if (keys.has(p.sheetKey!)) data.sheetKey = `saiu|${p.id}`;
      if (Object.keys(data).length) await tx.product.update({ where: { id: p.id }, data: { ...data, updatedAt: p.updatedAt } });
    }

    const oldest = await tx.product.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } });
    let when = +(oldest?.createdAt ?? new Date());
    for (const r of rows) {
      const old = pair.get(r);
      const photo = photos.get(r);
      if (!old) {
        if (!r.on) continue; // sem preço ou desativado: entra quando estiver pronto
        const name = tidyName(r.name, r.brand);
        let slug = slugify(name) || `produto-${r.code}`;
        if (await tx.product.findUnique({ where: { slug } })) slug = `${slug}-${slugify(r.key)}`;
        if (await tx.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
        when -= 60_000; // entram como os mais antigos: os personalizados continuam na frente da vitrine
        const s: Seen = { name: r.name, cat: r.cat, brand: r.brand, unit: r.unit, img: photo ? r.img : "", stock: r.stock };
        await tx.product.create({ data: { name, slug, price: r.price, stock: r.stock, categoryId: await category(r.cat), description: describe(r), images: JSON.stringify(photo ? [photo] : []), sheetKey: r.key, sheetSeen: JSON.stringify(s), createdAt: new Date(when), updatedAt: new Date(when) } });
        changes.push(`Produto novo: ${name}, ${money(r.price)}`);
        continue;
      }

      const was = seen.get(old.id)!;
      // Lê de novo aqui dentro: uma venda pode ter baixado o estoque enquanto a planilha era lida.
      const p = (await tx.product.findUnique({ where: { id: old.id } }))!;
      const data: Prisma.ProductUncheckedUpdateInput = {};
      if (plain(was.name) !== plain(r.name)) {
        data.name = tidyName(r.name, r.brand);
        if (data.name !== p.name) changes.push(`Nome: ${p.name} → ${data.name}`);
      }
      const label = (data.name as string) ?? p.name;
      if (r.price > 0 && p.price !== r.price) {
        data.price = r.price;
        if (p.comparePrice && p.comparePrice <= r.price) data.comparePrice = null;
        changes.push(`Preço de ${label}: ${money(p.price)} → ${money(r.price)}`);
      }
      // O estoque só muda quando muda lá: assim a venda do site não é desfeita na leitura seguinte.
      if (was.stock !== r.stock && p.stock !== r.stock) {
        data.stock = r.stock;
        changes.push(`Estoque de ${label}: ${stockText(p.stock)} → ${stockText(r.stock)}`);
      }
      if (storeCategory(was.cat) !== storeCategory(r.cat)) data.categoryId = await category(r.cat);
      if (p.description === describe(was)) data.description = describe(r);
      if (photo) {
        data.images = JSON.stringify([photo, ...parseImages(p.images).filter((u) => !/^\/uploads\/(plan|prod)-/.test(u))].slice(0, 10));
        changes.push(`Foto nova: ${label}`);
      }
      if (!r.on && p.active) { data.active = false; data.sheetOff = true; changes.push(`Ficou oculto: ${label}`); }
      if (r.on && p.sheetOff) { data.active = true; data.sheetOff = false; changes.push(`Voltou para a loja: ${label}`); }

      const s: Seen = { name: r.name, cat: r.cat, brand: r.brand, unit: r.unit, img: photo ? r.img : was.img, stock: r.stock };
      const text = JSON.stringify(s);
      if (Object.keys(data).length || text !== p.sheetSeen || p.sheetKey !== r.key) {
        await tx.product.update({ where: { id: p.id }, data: { ...data, sheetKey: r.key, sheetSeen: text, updatedAt: p.updatedAt } });
      }
    }
  }, { timeout: 60_000, maxWait: 10_000 });

  const visible = await prisma.product.count({ where: { sheetKey: { not: null }, active: true } });
  return { report: { total: rows.length, visible, warnings }, changes };
}

const shared = globalThis as unknown as { sheetRun?: Promise<string>; sheetTimer?: NodeJS.Timeout };

/** Lê a planilha agora. Devolve o erro em texto, ou vazio se deu certo. Duas chamadas juntas viram uma leitura só. */
export function syncSheet(): Promise<string> {
  shared.sheetRun ??= (async () => {
    const c = await prisma.sheetSync.findUnique({ where: { id: 1 } });
    if (!c?.docId) return "A planilha ainda não foi ligada à loja.";
    const now = new Date();
    try {
      const { report, changes } = await run(c.docId, c.gid);
      const log = [...changes.map((text) => ({ at: now.toISOString(), text })), ...sheetChanges(c.changes)].slice(0, 200);
      await prisma.sheetSync.update({ where: { id: 1 }, data: { triedAt: now, okAt: now, error: "", report: JSON.stringify(report), changes: JSON.stringify(log) } });
      return "";
    } catch (e) {
      const error = e instanceof SheetError ? e.message : "Algo deu errado ao gravar os produtos. Nada foi mudado.";
      if (!(e instanceof SheetError)) console.error("planilha:", e);
      await prisma.sheetSync.update({ where: { id: 1 }, data: { triedAt: now, error } });
      return error;
    }
  })().finally(() => {
    shared.sheetRun = undefined;
  });
  return shared.sheetRun;
}

export function startSheetSync() {
  if (shared.sheetTimer) return;
  const tick = async () => {
    try {
      if ((await prisma.sheetSync.findUnique({ where: { id: 1 }, select: { on: true } }))?.on) await syncSheet();
    } catch (e) {
      console.error("planilha:", e);
    }
  };
  setTimeout(tick, 5_000).unref();
  shared.sheetTimer = setInterval(tick, EVERY);
  shared.sheetTimer.unref();
}
