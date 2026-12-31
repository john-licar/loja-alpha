import Link from "@/components/link";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cityList, freeCity } from "@/lib/delivery";
import { money } from "@/lib/format";
import { stripSpeed, stripStyle } from "@/lib/empresas";
import { coverImage } from "@/lib/options";
import { cookies } from "next/headers";
import { parseSeen, SEEN_COOKIE, shuffleFresh } from "@/lib/rodizio";
import { SeenProducts } from "@/components/seen-products";
import { AdsCarousel, type Slide } from "@/components/ads";
import { CompanyStrip } from "@/components/company-strip";
import { MobileHome } from "@/components/mobile-home";
import { ProductCard } from "@/components/product-card";

export const dynamic = "force-dynamic";

export default async function Home() {
  const s = await getSettings();
  const [all, ads, companies, jar] = await Promise.all([
    prisma.product.findMany({ where: { active: true }, include: { category: true } }),
    prisma.ad.findMany({ where: { active: true }, orderBy: [{ position: "asc" }, { id: "asc" }], take: 6 }),
    s.companiesOn ? prisma.company.findMany({ where: { active: true }, select: { id: true, name: true, logo: true, link: true, trade: true }, orderBy: [{ position: "asc" }, { id: "asc" }], take: 60 }) : [],
    cookies(),
  ]);

  // A cada visita a vitrine muda: quem não apareceu da última vez vem primeiro (lib/rodizio.ts).
  const seen = parseSeen(jar.get(SEEN_COOKIE)?.value);
  const mixed = shuffleFresh(all, seen);
  const own = mixed.filter((p) => p.kind === "OWN");
  const partners = mixed.filter((p) => p.kind === "AFFILIATE").slice(0, 10);
  const promos = own.filter((p) => p.comparePrice && p.stock !== 0);
  // Destaques: os marcados no painel que ainda não apareceram; completa com outros da loja.
  const featured = own.filter((p) => p.featured && p.stock !== 0 && !seen.has(p.id)).slice(0, 5);
  featured.push(...own.filter((p) => !featured.includes(p)).slice(0, 5 - featured.length));
  const rest = own.filter((p) => !featured.includes(p));
  const latest = rest.slice(0, 15);
  const phone = [...featured, ...rest, ...partners];

  const freeIn = freeCity(cityList(s));

  // Carrossel: banner do painel, anúncios criados no painel e até 3 promoções reais de produtos.
  const slides: Slide[] = [
    { key: "banner", kind: "banner", title: s.bannerTitle, text: s.bannerSubtitle, cta: s.bannerCta || "Ver produtos", href: s.bannerLink || "/busca", image: s.bannerImage || null },
    ...ads.map((a): Slide => ({ key: `ad-${a.id}`, kind: "ad", title: a.title, text: a.subtitle, cta: a.cta, href: a.link, image: a.image || null })),
    ...promos
      .filter((p) => p.comparePrice! > p.price)
      .slice(0, 3)
      .map((p): Slide => ({
        key: `p-${p.id}`,
        kind: "product",
        title: p.name,
        text: "",
        cta: "Ver produto",
        href: `/produto/${p.slug}`,
        image: coverImage(p),
        categorySlug: p.category?.slug,
        price: money(p.price),
        oldPrice: money(p.comparePrice!),
      })),
  ];

  const strip = companies.length > 0 && <CompanyStrip title={s.companiesTitle} text={s.companiesText} style={stripStyle(s.companiesStyle)} speed={stripSpeed(s.companiesSpeed)} items={companies} />;

  return (
    <>
      <div className="hero d-home">
        <AdsCarousel slides={slides} />
      </div>
      <div className="wrap home d-home">
      {featured.length > 0 && (
        <section className="section o-feat" aria-labelledby="h-feat">
          <div className="section-head">
            <h2 id="h-feat">Destaques da AlphaStore</h2>
            <Link href="/busca?tipo=loja">Ver todos</Link>
          </div>
          <div className="rail">
            {featured.map((p) => (
              <ProductCard key={p.id} p={p} freeIn={freeIn} />
            ))}
          </div>
        </section>
      )}

      {strip}

      {partners.length > 0 && (
        <section className="section o-rest" aria-labelledby="h-aff">
          <div className="section-head">
            <h2 id="h-aff">Achados de parceiros</h2>
            <Link href="/busca?tipo=parceiros">Ver todos</Link>
          </div>
          <p className="section-note">Vendidos e entregues pela loja parceira. Você finaliza a compra no site dela.</p>
          <div className="rail">
            {partners.map((p) => (
              <ProductCard key={p.id} p={p} freeIn={freeIn} />
            ))}
          </div>
        </section>
      )}

      {latest.length > 0 && (
        <section className="section o-rest" aria-labelledby="h-all">
          <div className="section-head">
            <h2 id="h-all">Produtos AlphaStore</h2>
            <Link href="/busca?tipo=loja">Ver todos</Link>
          </div>
          <div className="grid">
            {latest.map((p) => (
              <ProductCard key={p.id} p={p} freeIn={freeIn} />
            ))}
          </div>
        </section>
      )}
      </div>
      {/* No celular as ofertas têm quadro próprio, então o banner fica só com a loja e os anúncios. */}
      <SeenProducts ids={phone.slice(0, 30).map((p) => p.id)} />
      <MobileHome products={phone} slides={slides.filter((x) => x.kind !== "product")} freeIn={freeIn} whatsapp={s.whatsapp} instagram={s.instagram} strip={strip} />
    </>
  );
}
