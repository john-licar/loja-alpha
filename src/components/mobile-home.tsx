import Link from "@/components/link";
import { ChevronRight, Package, Store, Tag } from "lucide-react";
import { discountPercent, money } from "@/lib/format";
import { colorsSoldOut, coverImage } from "@/lib/options";
import { AdsCarousel, type Slide } from "./ads";
import { AnaAvatar, AnaButton } from "./ana-link";
import { InstagramIcon, WhatsAppIcon } from "./icons";
import { Price } from "./price";
import { ProductCard, type CardProduct } from "./product-card";
import { ProductImage } from "./product-image";

const OFFERS = 3;
const FEED = 30;

/** Alturas aproximadas (em larguras de coluna), só para as duas colunas terminarem juntas. */
const H_ADS = 1.5;
const H_CARD = 1.55;

/** Página inicial no celular: atalhos e duas colunas, no modelo dos aplicativos de loja. */
export function MobileHome({ products, slides, freeIn, whatsapp, instagram, strip }: { products: CardProduct[]; slides: Slide[]; freeIn: string; whatsapp: string; instagram: string; strip?: React.ReactNode }) {
  const off = (p: CardProduct) => discountPercent(p.price, p.comparePrice) ?? 0;
  const discounted = products.filter((p) => off(p) > 0 && p.stock !== 0 && !colorsSoldOut(p));
  // Os produtos já chegam embaralhados; entre as ofertas sorteadas, a maior vem primeiro.
  const offers = discounted.slice(0, OFFERS).sort((a, b) => off(b) - off(a));
  const best = Math.max(0, ...discounted.map(off));
  const shown = new Set(offers.map((p) => p.id));

  // Dois produtos da loja para cada um de parceiro; o que já está nas ofertas não se repete.
  const own = products.filter((p) => p.kind === "OWN" && !shown.has(p.id));
  const partners = products.filter((p) => p.kind !== "OWN" && !shown.has(p.id));
  const feed: CardProduct[] = [];
  while (feed.length < FEED && (own.length || partners.length)) feed.push(...own.splice(0, 2), ...partners.splice(0, 1));

  const left: CardProduct[] = [];
  const right: CardProduct[] = [];
  let hl = H_ADS + (offers.length ? 0.35 + offers.length * 0.52 : 0);
  let hr = 0;
  for (const p of feed.slice(0, FEED)) {
    if (hr <= hl) {
      right.push(p);
      hr += H_CARD;
    } else {
      left.push(p);
      hl += H_CARD;
    }
  }

  return (
    <div className="m-home">
      <div className="m-top">
        <AnaButton className="m-strip">
          <AnaAvatar size={28} />
          <strong>Ana</strong>
          <span>Monte seu pedido conversando</span>
          <ChevronRight aria-hidden="true" />
        </AnaButton>
      </div>

      <nav className="m-short" aria-label="Atalhos">
        <Link href="/busca?tipo=ofertas">
          <span className="m-ico"><Tag aria-hidden="true" />{discounted.length > 0 && <b className="num">até {best}%</b>}</span>
          Ofertas
        </Link>
        <Link href="/compras"><span className="m-ico"><Package aria-hidden="true" /></span>Compras</Link>
        <Link href="/busca?tipo=parceiros"><span className="m-ico"><Store aria-hidden="true" /></span>Parceiros</Link>
        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener"><span className="m-ico"><WhatsAppIcon /></span>WhatsApp</a>
        <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener"><span className="m-ico"><InstagramIcon /></span>Instagram</a>
      </nav>

      {strip}

      <div className="m-feed">
        <div className="m-col">
          <div className="m-ads"><AdsCarousel slides={slides} /></div>
          {offers.length > 0 && (
            <section className="m-offers" aria-labelledby="h-ofertas">
              <Link href="/busca?tipo=ofertas" className="m-offers-head">
                <h2 id="h-ofertas">Ofertas</h2>
                <span>Ver todas</span>
              </Link>
              <ul>
                {offers.map((p) => (
                  <li key={p.id}>
                    <Link href={`/produto/${p.slug}`}>
                      <span className="m-thumb"><ProductImage src={coverImage(p)} alt="" categorySlug={p.category?.slug} /></span>
                      <span className="m-offer">
                        <span className="m-offer-name">{p.name}</span>
                        <b className="num">{off(p)}% OFF</b>
                        <s className="num">{money(p.comparePrice!)}</s>
                        <Price cents={p.price} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {left.map((p) => <ProductCard key={p.id} p={p} freeIn={freeIn} />)}
        </div>
        <div className="m-col">
          {right.map((p) => <ProductCard key={p.id} p={p} freeIn={freeIn} />)}
        </div>
      </div>
      <Link href="/busca" className="btn btn-outline btn-block">Ver todos os produtos</Link>
    </div>
  );
}
