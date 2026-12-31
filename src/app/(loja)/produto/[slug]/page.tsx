import Link from "@/components/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { shuffleFresh } from "@/lib/rodizio";
import { getSettings } from "@/lib/settings";
import { cityList, freeCity } from "@/lib/delivery";
import { discountPercent, isSample, money, offerLabel, parseImages, storeLabel } from "@/lib/format";
import { Gallery } from "@/components/gallery";
import { BuyBox } from "@/components/add-to-cart";
import { ProductChoice } from "@/components/product-choice";
import { PREVIEWS, colorsSoldOut, coverImage, parseColors, parseSizes } from "@/lib/options";
import { ProductCard } from "@/components/product-card";
import { TrackView } from "@/components/track";
import { AnaButton } from "@/components/ana-link";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  return prisma.product.findFirst({ where: { slug, active: true }, include: { category: true } });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: "Produto não encontrado" };
  const img = coverImage(p);
  return {
    title: p.name,
    description: p.description.slice(0, 160) || `${p.name} por ${money(p.price)} na AlphaStore.`,
    openGraph: { title: p.name, images: img ? [img] : ["/logo.jpg"] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();

  const s = await getSettings();
  const images = parseImages(p.images);
  const own = p.kind === "OWN";
  const colors = own ? parseColors(p.colors) : [];
  const off = discountPercent(p.price, p.comparePrice);
  const isAff = p.kind === "AFFILIATE";
  const cities = cityList(s);
  const freeIn = freeCity(cities);

  const related = shuffleFresh(await prisma.product.findMany({
    where: { active: true, id: { not: p.id }, ...(p.categoryId ? { categoryId: p.categoryId } : {}) },
    include: { category: true },
  })).slice(0, 5);

  const stockText =
    p.stock === 0 || colorsSoldOut(p)
      ? { cls: "out", text: "Esgotado no momento" }
      : p.stock === null
        ? { cls: "", text: "Produzido sob encomenda" }
        : p.stock <= 5
          ? { cls: "low", text: `Últimas ${p.stock} unidades` }
          : { cls: "", text: "Em estoque" };

  const item = { id: p.id, slug: p.slug, name: p.name, price: p.price, image: coverImage(p), maxQty: p.stock };
  const options = { colors, sizes: parseSizes(p.sizes), askSize: p.askSize, askText: p.askText, askPhoto: p.askPhoto };
  const art = own && !!p.askText && Object.hasOwn(PREVIEWS, p.preview) && stockText.cls !== "out";

  const info = (
    <>
          <div className="buy-meta">
            {isAff ? (
              <span className={`chip chip-store ${p.affiliateStore ?? "OUTRO"}`} style={{ position: "static" }}>
                {storeLabel(p.affiliateStore)}
              </span>
            ) : (
              <span className="chip chip-own">Vendido pela AlphaStore</span>
            )}
            {p.category && <span>{p.category.name}</span>}
            {isSample(p.description) && <span className="chip chip-sample" style={{ position: "static" }}>Produto de exemplo</span>}
          </div>
          <h1>{p.name}</h1>

          <div className="buy-price">
            {p.comparePrice && p.comparePrice > p.price && <div className="old num">{money(p.comparePrice)}</div>}
            <div className="now">
              <strong className="num">{money(p.price)}</strong>
              {off && <span className="off num">{off}% OFF</span>}
            </div>
            {isAff && <small className="muted">Preço informado pela loja parceira; pode mudar no site dela.</small>}
          </div>
    </>
  );
  const deliver = (
              <div className="deliver">
                <div className={`deliver-row${freeIn ? " ok" : ""}`}>
                  <Truck aria-hidden="true" />
                  <div>
                    <strong>{freeIn ? `Entrega grátis em ${freeIn}` : "Entrega na sua cidade"}</strong>
                    {s.freeShippingMin > 0 && <div className="muted">Nas outras cidades, grátis em compras acima de {money(s.freeShippingMin)}</div>}
                    {s.pickup && <div className="muted">Ou retire na loja, sem taxa.</div>}
                  </div>
                </div>
                <div className="deliver-row">
                  <MapPin aria-hidden="true" />
                  <div>
                    <strong>Atendemos</strong>
                    <div className="muted">{cities.map((c) => `${c.name} (${c.fee === null ? "a combinar" : c.fee ? money(c.fee) : "grátis"})`).join(", ")}{s.otherCities && ". Outras cidades: frete a combinar."}</div>
                  </div>
                </div>
                <div className="deliver-row">
                  <ShieldCheck aria-hidden="true" />
                  <div>
                    <Link href="/trocas" className="link-btn">Trocas, devoluções e garantia</Link>
                    <div className="muted">7 dias para desistir depois de receber.{s.leadTime && ` Prazo de produção: ${s.leadTime}.`}</div>
                  </div>
                </div>
                <div className="deliver-row">
                  <MessageCircle aria-hidden="true" />
                  <div>
                    <AnaButton className="link-btn" text={`Tenho uma dúvida sobre: ${p.name}`}>
                      Tirar dúvidas com a Ana
                    </AnaButton>
                    <div className="muted">Personalização, prazos e pagamento.</div>
                  </div>
                </div>
              </div>
  );

  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <TrackView id={p.id} />
      <nav className="crumbs" aria-label="Você está em">
        <Link href="/">Início</Link>
        <span aria-hidden="true">›</span>
        {p.category ? (
          <Link href={`/busca?categoria=${p.category.slug}`}>{p.category.name}</Link>
        ) : (
          <Link href="/busca">Produtos</Link>
        )}
      </nav>

      <ProductChoice key={p.id}>
      {art ? (
        <div className="pdp art">
          <BuyBox
            item={item}
            options={options}
            art={{ kind: p.preview, extra: images.filter((src) => !colors.some((c) => c.image === src)), info, after: <><p className={`stock ${stockText.cls}`}>{stockText.text}</p>{deliver}</> }}
          />
        </div>
      ) : (
      <div className="pdp">
        <Gallery images={images} colors={colors} alt={p.name} categorySlug={p.category?.slug} />

        <div className="buy">
          {info}

          {isAff ? (
            <>
              <div className="buy-bar">
                <a className="btn btn-primary btn-lg" href={`/ir/${p.id}`} target="_blank" rel="sponsored noopener">
                  {offerLabel(p.affiliateStore)}
                  <ExternalLink aria-hidden="true" />
                </a>
              </div>
              <p className="disclose">
                Este produto é vendido e entregue pela {storeLabel(p.affiliateStore)}. Ao comprar pelo nosso link você paga o mesmo preço e
                a AlphaStore pode receber uma comissão. Troca, devolução e garantia são pedidas a essa loja.
              </p>
            </>
          ) : (
            <>
              <p className={`stock ${stockText.cls}`}>{stockText.text}</p>
              <BuyBox item={item} options={options} />
              {deliver}
            </>
          )}
        </div>
      </div>
      )}
      </ProductChoice>

      {p.description && (
        <section className="desc" aria-labelledby="h-desc">
          <h2 id="h-desc">Descrição</h2>
          <p>{p.description}</p>
        </section>
      )}

      {related.length > 0 && (
        <section className="section" style={{ marginTop: 28 }} aria-labelledby="h-rel">
          <div className="section-head">
            <h2 id="h-rel">Você também pode gostar</h2>
          </div>
          <div className="grid">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} freeIn={freeIn} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
