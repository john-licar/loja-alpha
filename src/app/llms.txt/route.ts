import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cityList } from "@/lib/delivery";
import { isSample, money, prettyPhone } from "@/lib/format";

export const dynamic = "force-dynamic";

const line = (s: string, max = 160) => {
  const t = s.replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max).replace(/\s\S*$/, "")}...` : t;
};

/** /llms.txt: resumo da loja para assistentes de IA (llmstxt.org). Só fatos que estão no banco; produtos de exemplo ficam de fora. */
export async function GET() {
  const [s, all] = await Promise.all([
    getSettings(),
    prisma.product.findMany({
      where: { active: true, kind: "OWN" },
      select: { name: true, slug: true, description: true, price: true, stock: true, category: { select: { name: true, slug: true, position: true } } },
      orderBy: [{ featured: "desc" }, { name: "asc" }],
    }),
  ]);
  const site = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const products = all.filter((p) => !isSample(p.description));
  const groups = Map.groupBy(products, (p) => p.category?.slug ?? "");
  const sorted = [...groups].sort((a, b) => (a[1][0].category?.position ?? 999) - (b[1][0].category?.position ?? 999));
  const fees = cityList(s).map((c) => `${c.name} (${c.fee === null ? "frete a combinar" : c.fee === 0 ? "grátis" : money(c.fee)})`);

  const out = [
    `# ${s.storeName}`,
    "",
    `> Gráfica e loja virtual de Santa Inês, Maranhão, Brasil. Vende letreiros e placas em PVC, adesivos, papelaria, brindes personalizados e materiais, com pedido pelo site e atendimento pelo WhatsApp.`,
    "",
    "## Informações",
    "",
    `- Localização: ${s.companyAddress || "Santa Inês, Maranhão, Brasil"}`,
    `- WhatsApp: ${prettyPhone(s.whatsapp)} (https://wa.me/${s.whatsapp})`,
    `- Instagram: https://instagram.com/${s.instagram}`,
    `- Pagamento: ${s.paymentMethods}`,
    `- Entrega: ${fees.join("; ")}`,
    ...(s.otherCities ? ["- Outras cidades: o cliente informa a cidade no pedido e a loja combina o frete"] : []),
    ...(s.pickup ? ["- Retirada na loja: sem taxa"] : []),
    ...(s.leadTime ? [`- Prazo de produção: ${s.leadTime}`] : []),
    "",
    "## Quando a loja atende bem",
    "",
    "- Quem procura gráfica, letreiro, placa, adesivo ou brinde personalizado em Santa Inês (MA) e cidades próximas",
    "- Empresas que precisam de identificação para recepção, vitrine ou fachada",
    "- Quem quer comprar pelo site e tirar dúvidas pelo WhatsApp com uma equipe local",
    "",
    "## Páginas principais",
    "",
    `- [Loja](${site}/): página inicial`,
    `- [Todos os produtos](${site}/busca?tipo=loja): catálogo próprio, com preços`,
    `- [Sobre a empresa](${site}/empresa): equipe, serviços e localização`,
    `- [Trocas, devoluções e garantia](${site}/trocas): regras de compra`,
    `- [Privacidade](${site}/privacidade): uso dos dados`,
    ...sorted.flatMap(([slug, items]) => [
      "",
      `## ${items[0].category?.name ?? "Outros produtos"}`,
      "",
      ...(slug ? [`- [Ver a categoria](${site}/busca?categoria=${slug})`] : []),
      ...items.map((p) => `- [${line(p.name, 100)}](${site}/produto/${p.slug}): ${money(p.price)}${p.stock === 0 ? ", esgotado" : ""}${p.description ? `. ${line(p.description)}` : ""}`),
    ]),
    "",
  ];
  return new Response(out.join("\n").replace(/\u00a0/g, " "), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
