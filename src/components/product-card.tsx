import Link from "@/components/link";
import { ExternalLink, ShoppingCart, Truck } from "lucide-react";
import type { Category, Product } from "@prisma/client";
import { discountPercent, isSample, money, offerLabel, storeLabel } from "@/lib/format";
import { colorsSoldOut, coverImage, hasOptions, parseColors } from "@/lib/options";
import { Price } from "./price";
import { ProductImage } from "./product-image";
import { AddToCartButton } from "./add-to-cart";

export type CardProduct = Product & { category: Category | null };

export function ProductCard({ p, freeIn }: { p: CardProduct; freeIn: string }) {
  const img = coverImage(p);
  const colors = parseColors(p.colors);
  const out = p.stock === 0 || colorsSoldOut(p);
  const off = discountPercent(p.price, p.comparePrice);
  const isAff = p.kind === "AFFILIATE";
  const href = `/produto/${p.slug}`;

  return (
    <article className="card">
      <Link href={href} className="card-media" tabIndex={-1} aria-hidden="true">
        <ProductImage src={img} alt={p.name} categorySlug={p.category?.slug} />
      </Link>
      {isAff && <span className={`chip chip-store ${p.affiliateStore ?? "OUTRO"}`}>{storeLabel(p.affiliateStore)}</span>}
      {!isAff && p.featured && <span className="chip chip-hl">Destaque</span>}
      {isSample(p.description) && <span className="chip chip-sample">Exemplo</span>}
      <div className="card-body">
        <Link href={href} className="card-name">
          {p.name}
        </Link>
        <span className="card-old num">{p.comparePrice && p.comparePrice > p.price ? money(p.comparePrice) : ""}</span>
        <div className="card-price">
          <Price cents={p.price} />
          {off && <span className="off num">{off}% OFF</span>}
        </div>
        {isAff ? (
          <span className="card-src">Oferta de parceiro</span>
        ) : (
          freeIn && (
            <span className="ship">
              <Truck aria-hidden="true" /> <span><span className="ship-pre">Entrega </span><span className="ship-word">grátis</span> em {freeIn}</span>
            </span>
          )
        )}
        {!isAff && colors.length > 0 && (
          <span className="card-colors" role="img" aria-label={`Cores: ${colors.map((c) => c.name).join(", ")}`}>
            {colors.slice(0, 6).map((c) => (
              <i key={c.name} style={{ background: c.hex }} />
            ))}
            {colors.length > 6 && <small>+{colors.length - 6}</small>}
          </span>
        )}
        <div className="card-actions">
          {isAff ? (
            <a className="btn btn-outline" href={`/ir/${p.id}`} target="_blank" rel="sponsored noopener">
              {offerLabel(p.affiliateStore)}
              <ExternalLink aria-hidden="true" />
            </a>
          ) : hasOptions(p) && !out ? (
            <Link href={href} className="btn btn-soft">
              <ShoppingCart className="phone-ico" aria-hidden="true" />
              Escolher opções
            </Link>
          ) : (
            <AddToCartButton
              item={{ id: p.id, slug: p.slug, name: p.name, price: p.price, image: img, maxQty: out ? 0 : p.stock }}
            />
          )}
        </div>
      </div>
    </article>
  );
}
