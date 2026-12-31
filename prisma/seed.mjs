// Dados iniciais de exemplo. Rode com: npm run db:seed
// Os produtos são EXEMPLOS: edite ou exclua pelo painel /admin.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "Canecas", slug: "canecas", position: 1 },
  { name: "Adesivos", slug: "adesivos", position: 3 },
  { name: "Papelaria", slug: "papelaria", position: 4 },
  { name: "Brindes", slug: "brindes", position: 5 },
  { name: "Tecnologia", slug: "tecnologia", position: 6 },
  { name: "Casa", slug: "casa", position: 7 },
];

const EX = "Produto de exemplo. Edite ou exclua no painel administrativo.";

const products = [
  { name: "Caneca personalizada com foto 325 ml", cat: "canecas", price: 3490, comparePrice: 3990, featured: true, stock: 40, description: `Caneca de cerâmica branca com a sua foto ou arte. Pode ir ao micro-ondas. ${EX}` },
  { name: "Caneca mágica que revela a estampa", cat: "canecas", price: 4990, featured: true, stock: 15, description: `A estampa aparece quando a bebida quente é servida. ${EX}` },
  { name: "Cartela de adesivos vinil recortados", cat: "adesivos", price: 1500, stock: 100, description: `Adesivos à prova d'água com recorte eletrônico. ${EX}` },
  { name: "Adesivo para vitrine e fachada (m²)", cat: "adesivos", price: 8000, stock: null, description: `Vinil impresso em alta resolução, preço por metro quadrado. ${EX}` },
  { name: "500 cartões de visita 4x4 cores", cat: "papelaria", price: 9900, comparePrice: 12000, featured: true, stock: null, description: `Papel couchê 300 g com verniz. Arte inclusa. ${EX}` },
  { name: "Convite de aniversário personalizado (50 un.)", cat: "papelaria", price: 7500, stock: null, description: `Convites impressos com a arte da sua festa. ${EX}` },
  { name: "Chaveiro personalizado em acrílico", cat: "brindes", price: 900, stock: 200, description: `Ótimo para lembrancinhas. Pedido mínimo de 10 unidades. ${EX}` },
  { name: "Squeeze de alumínio personalizado 500 ml", cat: "brindes", price: 3900, stock: 30, description: `Garrafinha com o seu nome ou logo gravado. ${EX}` },
  // Afiliados (exemplos)
  { name: "Fone de ouvido Bluetooth sem fio", cat: "tecnologia", price: 8990, comparePrice: 12990, kind: "AFFILIATE", affiliateStore: "AMAZON", affiliateUrl: "https://www.amazon.com.br/", featured: true, description: `Oferta de parceiro. ${EX}` },
  { name: "Carregador turbo USB-C 20W", cat: "tecnologia", price: 4990, kind: "AFFILIATE", affiliateStore: "MERCADO_LIVRE", affiliateUrl: "https://www.mercadolivre.com.br/", description: `Oferta de parceiro. ${EX}` },
  { name: "Luminária LED de mesa recarregável", cat: "casa", price: 5990, comparePrice: 7990, kind: "AFFILIATE", affiliateStore: "SHOPEE", affiliateUrl: "https://shopee.com.br/", featured: true, description: `Oferta de parceiro. ${EX}` },
  { name: "Impressora multifuncional tanque de tinta", cat: "tecnologia", price: 89900, comparePrice: 99900, kind: "AFFILIATE", affiliateStore: "AMAZON", affiliateUrl: "https://www.amazon.com.br/", description: `Oferta de parceiro. ${EX}` },
  { name: "Organizador de mesa em bambu", cat: "casa", price: 3990, kind: "AFFILIATE", affiliateStore: "SHOPEE", affiliateUrl: "https://shopee.com.br/", description: `Oferta de parceiro. ${EX}` },
];

function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  await prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }

  const count = await prisma.product.count();
  if (count > 0) {
    console.log(`Já existem ${count} produtos, exemplos não foram inseridos.`);
    return;
  }

  for (const p of products) {
    const cat = await prisma.category.findUnique({ where: { slug: p.cat } });
    await prisma.product.create({
      data: {
        name: p.name,
        slug: slugify(p.name),
        description: p.description,
        price: p.price,
        comparePrice: p.comparePrice ?? null,
        kind: p.kind ?? "OWN",
        affiliateStore: p.affiliateStore ?? null,
        affiliateUrl: p.affiliateUrl ?? null,
        stock: p.stock === undefined ? null : p.stock,
        featured: !!p.featured,
        categoryId: cat?.id ?? null,
      },
    });
  }
  console.log(`Inseridos ${products.length} produtos de exemplo.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
