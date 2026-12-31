"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, saveUploads } from "@/lib/admin";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { CARRIERS } from "@/lib/pedido-types";
import { ORDER_STATUS, onlyDigits, parseMoney, slugify } from "@/lib/format";
import { couponCode } from "@/lib/coupon";
import { setOrderStatus } from "@/lib/orders";
import { storeDay } from "@/lib/day";
import { syncSheet } from "@/lib/planilha";
import { ENTRY_CATEGORIES } from "@/lib/finance-types";
import { formatDoc, normalizePixKey, PIX_TYPES, pixText } from "@/lib/pix";
import { PREVIEWS, isHex, type ColorOption } from "@/lib/options";
import { findCity, type City } from "@/lib/delivery";
import { isExample, stripSpeed, stripStyle, TRADES } from "@/lib/empresas";

export type FormState = { ok?: boolean; error?: string; message?: string };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/* ---------------- Login ---------------- */
export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { error: "Defina ADMIN_PASSWORD no arquivo .env." };
  await new Promise((r) => setTimeout(r, 400)); // freia tentativas
  if (str(fd, "password") !== expected) return { error: "Senha incorreta." };
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* ---------------- Produtos ---------------- */
export async function saveProduct(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const name = str(fd, "name");
  // Produto da planilha: preço e estoque só mudam lá.
  const sheet = id ? await prisma.product.findFirst({ where: { id, sheetKey: { not: null } }, select: { price: true, stock: true } }) : null;
  const kind = !sheet && str(fd, "kind") === "AFFILIATE" ? "AFFILIATE" : "OWN";
  const price = sheet ? sheet.price : parseMoney(str(fd, "price"));
  const comparePrice = parseMoney(str(fd, "comparePrice"));
  const stockRaw = str(fd, "stock");
  const stock = stockRaw === "" ? null : Math.max(0, Math.floor(Number(stockRaw)));
  const affiliateUrl = str(fd, "affiliateUrl");

  if (name.length < 2) return { error: "Informe o nome do produto." };
  if (price === null || price < 0) return { error: "Informe um preço válido, ex.: 34,90." };
  if (stockRaw !== "" && !Number.isFinite(stock)) return { error: "Estoque deve ser um número (ou vazio para sob encomenda)." };
  if (kind === "AFFILIATE" && !/^https?:\/\/\S+$/i.test(affiliateUrl)) return { error: "Cole o link de afiliado completo (começando com https://)." };

  // Imagens: as que ficaram + URLs coladas + arquivos enviados
  const kept = fd.getAll("keepImage").map(String).filter(Boolean);
  const pasted = str(fd, "imageUrls")
    .split(/\s+/)
    .filter((u) => /^https?:\/\//i.test(u));
  // Cores: confere os nomes antes de gravar qualquer foto
  const colorKeys = kind === "OWN" ? fd.getAll("colorKey").map(String).slice(0, 30) : [];
  const colorNames = colorKeys.map((k) => str(fd, `colorName_${k}`).slice(0, 30));
  if (colorNames.some((n) => !n)) return { error: "Dê um nome para cada cor (ou remova a que está vazia)." };
  const repeated = colorNames.find((n, i) => colorNames.findIndex((x) => x.toLowerCase() === n.toLowerCase()) !== i);
  if (repeated) return { error: `A cor “${repeated}” está repetida.` };

  const { urls, errors } = await saveUploads(fd.getAll("files") as File[]);
  if (errors.length) return { error: errors.join(" ") };
  const images = [...kept, ...pasted, ...urls].slice(0, 10);

  const colors: ColorOption[] = [];
  for (const [i, k] of colorKeys.entries()) {
    const up = await saveUploads([fd.get(`colorFile_${k}`) as File]);
    if (up.errors.length) return { error: `Cor ${colorNames[i]}: ${up.errors.join(" ")}` };
    const hex = str(fd, `colorHex_${k}`);
    colors.push({
      name: colorNames[i],
      hex: isHex(hex) ? hex : "#cccccc",
      image: up.urls[0] ?? str(fd, `colorImage_${k}`),
      available: fd.get(`colorOn_${k}`) === "on",
    });
  }
  const askSize = kind === "OWN" && fd.get("askSize") === "on";
  const sizes = kind === "OWN" && !askSize ? [...new Set(str(fd, "sizes").split(/[,\n]/).map((x) => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 20) : [];

  let slug = slugify(str(fd, "slug") || name) || `produto-${Date.now()}`;
  const clash = await prisma.product.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) } });
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const categoryId = Number(fd.get("categoryId")) || null;
  const data = {
    name,
    slug,
    kind,
    description: str(fd, "description"),
    price,
    comparePrice: comparePrice && comparePrice > price ? comparePrice : null,
    ...(sheet ? {} : { stock: kind === "AFFILIATE" ? null : stock }),
    images: JSON.stringify(images),
    colors: JSON.stringify(colors),
    sizes: JSON.stringify(sizes),
    askSize,
    askText: kind === "OWN" ? str(fd, "askText").slice(0, 60) : "",
    preview: kind === "OWN" && Object.hasOwn(PREVIEWS, str(fd, "preview")) ? str(fd, "preview") : "",
    askPhoto: kind === "OWN" && fd.get("askPhoto") === "on",
    affiliateUrl: kind === "AFFILIATE" ? affiliateUrl : null,
    affiliateStore: kind === "AFFILIATE" ? str(fd, "affiliateStore") || "OUTRO" : null,
    active: fd.get("active") === "on",
    featured: fd.get("featured") === "on",
    categoryId,
  };

  if (id) await prisma.product.update({ where: { id }, data });
  else await prisma.product.create({ data });

  revalidatePath("/", "layout");
  redirect(`/admin/produtos?salvo=${encodeURIComponent(name)}`);
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  // Produto da planilha só é ocultado: apagado, voltaria na leitura seguinte.
  const hidden = await prisma.product.updateMany({ where: { id, sheetKey: { not: null } }, data: { active: false, sheetOff: false } });
  if (id && !hidden.count) await prisma.product.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
  redirect("/admin/produtos");
}

export async function toggleProduct(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const p = await prisma.product.findUnique({ where: { id } });
  if (p) await prisma.product.update({ where: { id }, data: { active: !p.active } });
  revalidatePath("/", "layout");
}

/* ---------------- Planilha ---------------- */
export async function pullSheet(): Promise<FormState> {
  await requireAdmin();
  const error = await syncSheet();
  revalidatePath("/", "layout");
  return error ? { error } : { ok: true };
}

export async function toggleSheet() {
  await requireAdmin();
  const c = await prisma.sheetSync.findUnique({ where: { id: 1 } });
  if (c) await prisma.sheetSync.update({ where: { id: 1 }, data: { on: !c.on } });
  revalidatePath("/admin", "layout");
}

/* ---------------- Anúncios ---------------- */
export async function saveAd(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const title = str(fd, "title");
  const link = str(fd, "link") || "/busca";
  if (title.length < 2) return { error: "Informe o título do anúncio." };
  if (!/^(\/(?!\/)|https?:\/\/)\S*$/i.test(link)) return { error: "O link deve começar com / (página da loja) ou https://." };

  const { urls, errors } = await saveUploads([fd.get("imageFile") as File].filter(Boolean));
  if (errors.length) return { error: errors.join(" ") };
  const current = id ? await prisma.ad.findUnique({ where: { id } }) : null;
  const image = urls[0] ?? (fd.get("removeImage") === "on" ? "" : (current?.image ?? ""));

  const data = {
    title,
    subtitle: str(fd, "subtitle"),
    cta: str(fd, "cta") || "Ver mais",
    link,
    image,
    active: fd.get("active") === "on",
    position: Number(fd.get("position")) || 0,
  };
  if (id) await prisma.ad.update({ where: { id }, data });
  else await prisma.ad.create({ data });
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Anúncio salvo." : "Anúncio criado." };
}

export async function deleteAd(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.ad.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}

/* ---------------- Empresas (faixa animada) ---------------- */
export async function saveStrip(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const title = str(fd, "title").slice(0, 70);
  if (title.length < 2) return { error: "Escreva o título da faixa." };
  await prisma.setting.update({
    where: { id: 1 },
    data: { companiesOn: fd.get("on") === "on", companiesTitle: title, companiesText: str(fd, "text").slice(0, 120), companiesStyle: stripStyle(str(fd, "style")), companiesSpeed: stripSpeed(str(fd, "speed")) },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Aparência salva. Já está na loja." };
}

export async function saveCompany(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const name = str(fd, "name").slice(0, 50);
  if (name.length < 2) return { error: "Informe o nome da empresa." };
  // Aceita "@empresa", "empresa.com.br" e o endereço completo.
  let link = str(fd, "link").slice(0, 300);
  if (/^@[\w.]+$/.test(link)) link = `https://instagram.com/${link.slice(1)}`;
  else if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(link)) link = `https://${link}`;
  if (link && !/^https?:\/\/[^\s/]+\.\S+$/i.test(link)) return { error: "O link não parece certo. Use, por exemplo, https://instagram.com/empresa ou @empresa." };

  const { urls, errors } = await saveUploads([fd.get("logoFile") as File].filter(Boolean));
  if (errors.length) return { error: errors.join(" ") };
  const current = id ? await prisma.company.findUnique({ where: { id } }) : null;
  const data = {
    name,
    link,
    logo: urls[0] ?? (fd.get("removeLogo") === "on" ? "" : (current?.logo ?? "")),
    trade: Object.hasOwn(TRADES, str(fd, "trade")) ? str(fd, "trade") : "OUTRO",
    active: fd.get("active") === "on",
    position: Math.trunc(Number(fd.get("position"))) || 0,
  };
  if (id) await prisma.company.update({ where: { id }, data });
  else await prisma.company.create({ data });
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Empresa salva." : `${name} entrou na faixa.` };
}

export async function deleteCompany(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.company.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}

export async function deleteExamples() {
  await requireAdmin();
  const all = await prisma.company.findMany({ select: { id: true, name: true } });
  await prisma.company.deleteMany({ where: { id: { in: all.filter((c) => isExample(c.name)).map((c) => c.id) } } });
  revalidatePath("/", "layout");
}

/* ---------------- Cupons ---------------- */
export async function saveCoupon(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const code = couponCode(str(fd, "code"));
  const kind = ["FIXED", "SHIPPING"].includes(str(fd, "kind")) ? str(fd, "kind") : "PERCENT";
  const value = kind === "SHIPPING" ? 0 : kind === "FIXED" ? (parseMoney(str(fd, "value")) ?? 0) : Number(str(fd, "value").replace("%", "").trim());
  const min = str(fd, "minSubtotal");
  const minSubtotal = min ? parseMoney(min) : 0;
  const expiresOn = str(fd, "expiresOn");
  const maxUses = Math.floor(Number(str(fd, "maxUses") || 0));

  if (code.length < 3) return { error: "O código precisa de pelo menos 3 letras ou números." };
  if (kind === "PERCENT" && (!Number.isInteger(value) || value < 1 || value > 100)) return { error: "A porcentagem deve ser um número inteiro de 1 a 100." };
  if (kind === "FIXED" && value <= 0) return { error: "Informe o valor do desconto, ex.: 15,00." };
  if (minSubtotal === null || minSubtotal < 0) return { error: "Informe uma compra mínima válida, ex.: 50,00." };
  if (expiresOn && !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn)) return { error: "Escolha uma data válida." };
  if (!Number.isFinite(maxUses) || maxUses < 0) return { error: "O limite de usos deve ser um número." };
  if (await prisma.coupon.findFirst({ where: { code, ...(id ? { id: { not: id } } : {}) } })) return { error: `Já existe um cupom ${code}.` };

  const data = { code, kind, value, minSubtotal, expiresOn, maxUses, active: fd.get("active") === "on" };
  if (id) await prisma.coupon.update({ where: { id }, data });
  else await prisma.coupon.create({ data });
  revalidatePath("/admin", "layout");
  return { ok: true, message: id ? "Cupom salvo." : `Cupom ${code} criado.` };
}

export async function deleteCoupon(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.coupon.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin", "layout");
}

/* ---------------- Categorias ---------------- */
export async function saveCategory(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const name = str(fd, "name");
  if (name.length < 2) return { error: "Informe o nome da categoria." };
  let slug = slugify(name);
  const clash = await prisma.category.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) } });
  if (clash) return { error: "Já existe uma categoria com esse nome." };
  const position = Number(fd.get("position")) || 0;
  if (id) await prisma.category.update({ where: { id }, data: { name, slug, position } });
  else {
    const max = await prisma.category.aggregate({ _max: { position: true } });
    await prisma.category.create({ data: { name, slug, position: position || (max._max.position ?? 0) + 1 } });
    slug = "";
  }
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Categoria atualizada." : "Categoria criada." };
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.category.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}

/* ---------------- Pedidos ---------------- */
export async function updateOrder(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const status = str(fd, "status");
  if (!id) return;
  if (ORDER_STATUS[status]) await setOrderStatus(id, status);
  revalidatePath("/admin", "layout");
}

/** Frete combinado com o cliente: entra no total e libera a cobrança. */
export async function setShipping(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const fee = parseMoney(str(fd, "shipping"));
  if (!id || fee === null || fee < 0) return;
  await prisma.order.updateMany({ where: { id, shippingPending: true }, data: { shipping: fee, shippingPending: false, total: { increment: fee } } });
  revalidatePath("/admin", "layout");
}

/** Previsão, transportadora e rastreio que o cliente vê na tela do pedido. */
export async function saveShipInfo(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (!id) return;
  const dueDay = str(fd, "dueDay");
  const carrier = str(fd, "carrier");
  await prisma.order.updateMany({
    where: { id },
    data: {
      dueDay: /^\d{4}-\d{2}-\d{2}$/.test(dueDay) ? dueDay : "",
      carrier: CARRIERS.includes(carrier) ? carrier : "",
      tracking: str(fd, "tracking").trim().slice(0, 300),
    },
  });
  revalidatePath("/admin", "layout");
}

export async function setPaid(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const paid = str(fd, "paid") === "1";
  if (id) {
    await prisma.order.updateMany({ where: { id, paid: !paid }, data: { paid, paidAt: paid ? new Date() : null } });
    // Pagamento conferido confirma o pedido novo (e dá baixa no estoque).
    const o = paid ? await prisma.order.findUnique({ where: { id }, select: { status: true } }) : null;
    if (o?.status === "NOVO") await setOrderStatus(id, "CONFIRMADO");
  }
  revalidatePath("/admin", "layout");
}

export async function deleteOrder(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.order.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin", "layout");
}

/* ---------------- Financeiro ---------------- */
export async function saveEntry(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const kind = str(fd, "kind") === "IN" ? "IN" : "OUT";
  const description = str(fd, "description").slice(0, 100);
  const amount = parseMoney(str(fd, "amount"));
  const day = str(fd, "day");
  const category = ENTRY_CATEGORIES[kind].find((c) => c === str(fd, "category")) ?? "Outros";
  if (description.length < 2) return { error: "Escreva uma descrição." };
  if (!amount || amount <= 0) return { error: "Informe um valor, ex.: 120,00." };
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return { error: "Escolha a data." };
  const paid = fd.get("paid") === "on";
  if (paid && day > storeDay()) return { error: "Essa data ainda não chegou. Desmarque a caixa para deixar em aberto até o vencimento." };
  await prisma.entry.create({ data: { kind, description, category, amount, day, paidDay: paid ? day : "" } });
  revalidatePath("/admin", "layout");
  return { ok: true, message: `“${description}” lançado.` };
}

export async function settleEntry(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.entry.updateMany({ where: { id, paidDay: "" }, data: { paidDay: storeDay() } });
  revalidatePath("/admin", "layout");
}

export async function deleteEntry(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (id) await prisma.entry.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin", "layout");
}

/* ---------------- Configurações ---------------- */
export async function saveSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const whatsapp = onlyDigits(str(fd, "whatsapp"));
  if (whatsapp.length < 10) return { error: "Informe o WhatsApp com DDD, ex.: (98) 98579-3545." };
  const wa = whatsapp.startsWith("55") && whatsapp.length >= 12 ? whatsapp : `55${whatsapp}`;

  // Cidades: 0 = grátis, vazio = frete a combinar
  const cityFeesIn = fd.getAll("cityFee").map((v) => String(v).trim());
  const cities: City[] = [];
  for (const [i, v] of fd.getAll("cityName").entries()) {
    const name = String(v).replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!name) continue;
    const fee = cityFeesIn[i] ? parseMoney(cityFeesIn[i]) : null;
    if (cityFeesIn[i] && (fee === null || fee < 0)) return { error: `A taxa de ${name} não é um valor válido, ex.: 10,00.` };
    if (findCity(cities, name)) return { error: `${name} está repetida na lista de cidades.` };
    cities.push({ name, fee });
  }
  if (!cities.length) return { error: "Informe pelo menos uma cidade atendida." };

  // Pix: chave vazia desliga o pagamento pelo site
  const pixKeyType = PIX_TYPES[str(fd, "pixKeyType")] ? str(fd, "pixKeyType") : "ALEATORIA";
  const pixRaw = str(fd, "pixKey");
  const pixKey = pixRaw ? normalizePixKey(pixKeyType, pixRaw) : "";
  const pixName = str(fd, "pixName").slice(0, 60);
  const pixCity = str(fd, "pixCity").slice(0, 40);
  if (pixKey === null) return { error: `A chave Pix não parece ser do tipo ${PIX_TYPES[pixKeyType]}. Confira a chave e o tipo.` };
  if (pixKey && (!pixText(pixName, 25) || !pixText(pixCity, 15))) return { error: "Para receber por Pix, informe também o nome do titular e a cidade." };

  // Dados de quem vende: podem ficar vazios, mas não errados
  const docRaw = str(fd, "companyDoc");
  const companyDoc = docRaw ? formatDoc(docRaw) : "";
  if (companyDoc === null) return { error: "O CPF ou CNPJ não confere. O CPF tem 11 números e o CNPJ tem 14; veja se não falta nenhum." };
  const companyEmail = str(fd, "companyEmail").slice(0, 100);
  if (companyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyEmail)) return { error: "O e-mail da loja não parece certo." };

  let bannerImage = str(fd, "bannerImage");
  if (fd.get("removeBanner") === "on") bannerImage = "";
  const { urls, errors } = await saveUploads([fd.get("bannerFile") as File].filter(Boolean));
  if (errors.length) return { error: errors.join(" ") };
  if (urls[0]) bannerImage = urls[0];

  const pct = Math.max(0, Math.min(90, Math.floor(Number(str(fd, "discountPercent")) || 0)));

  await prisma.setting.update({
    where: { id: 1 },
    data: {
      storeName: str(fd, "storeName") || "AlphaStore",
      whatsapp: wa,
      instagram: str(fd, "instagram").replace(/^@/, ""),
      cities: cities.map((c) => c.name).join(", "),
      cityFees: JSON.stringify(Object.fromEntries(cities.filter((c) => c.fee !== null).map((c) => [c.name, c.fee]))),
      otherCities: fd.get("otherCities") === "on",
      pickup: fd.get("pickup") === "on",
      paymentMethods: str(fd, "paymentMethods")
        .split(/[,\n]/)
        .map((c) => c.trim())
        .filter(Boolean)
        .join(", ") || "Pix",
      announcement: str(fd, "announcement")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 8)
        .join("\n"),
      freeShippingMin: parseMoney(str(fd, "freeShippingMin")) ?? 0,
      discountMin: parseMoney(str(fd, "discountMin")) ?? 0,
      discountPercent: pct,
      bannerTitle: str(fd, "bannerTitle") || "AlphaStore",
      bannerSubtitle: str(fd, "bannerSubtitle"),
      bannerCta: str(fd, "bannerCta") || "Ver produtos",
      bannerLink: str(fd, "bannerLink") || "/busca",
      bannerImage,
      pixKeyType,
      pixKey,
      pixName,
      pixCity,
      anaNotes: str(fd, "anaNotes").slice(0, 6000),
      companyName: str(fd, "companyName").slice(0, 100),
      companyDoc,
      companyAddress: str(fd, "companyAddress").slice(0, 200),
      companyEmail,
      leadTime: str(fd, "leadTime").slice(0, 60),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Configurações salvas." };
}
