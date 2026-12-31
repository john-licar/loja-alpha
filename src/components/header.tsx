import Link from "@/components/link";
import { Suspense } from "react";
import { MapPin, Package, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cityList, freeCity } from "@/lib/delivery";
import { CartButton, MiniCart } from "./header-client";
import { AnaAvatar, AnaButton } from "./ana-link";
import { MobileMenu } from "./mobile-menu";
import { CategoryTabs, SearchInput } from "./mobile-nav";

export async function Header({ query = "" }: { query?: string }) {
  const [settings, categories] = await Promise.all([
    getSettings(),
    prisma.category.findMany({ orderBy: { position: "asc" } }),
  ]);
  const cities = cityList(settings);
  const freeIn = freeCity(cities);

  return (
    <header className="hdr">
      <div className="wrap">
        <div className="hdr-row">
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <MobileMenu
              categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
              instagram={settings.instagram}
            />
            <Link href="/" className="brand" aria-label={`${settings.storeName}, página inicial`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.jpg" alt="" width={44} height={44} />
              <span className="brand-name">
                Alpha<b>Store</b>
              </span>
            </Link>
          </div>

          <form className="search" action="/busca" role="search">
            <label htmlFor="q" className="sr-only">
              Buscar produtos
            </label>
            <SearchInput query={query} />
            <button type="submit" aria-label="Buscar">
              <Search aria-hidden="true" />
            </button>
          </form>

          <div className="hdr-actions">
            <Link href="/compras" className="hdr-buys"><Package aria-hidden="true" /> <span>Minhas compras</span></Link>
            <CartButton />
            <AnaButton className="icon-btn only-phone">
              <AnaAvatar size={38} />
              <span className="sr-only">Falar com a Ana</span>
            </AnaButton>
          </div>
        </div>

        <div className="hdr-sub">
          <span className="hdr-loc">
            <MapPin aria-hidden="true" />
            <span>
              {freeIn ? "Entrega grátis em " : "Entregamos em "}
              <strong>{freeIn || `${cities[0]?.name ?? "Santa Inês"} e região`}</strong>
            </span>
          </span>
          <nav className="hdr-nav" aria-label="Categorias">
            {categories.map((c) => (
              <Link key={c.id} href={`/busca?categoria=${c.slug}`}>
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="push">
            <Link href="/categorias">Todas</Link>
            <Link href="/busca?tipo=parceiros">Ofertas de parceiros</Link>
          </div>
        </div>
        <Suspense>
          <CategoryTabs categories={categories.map((c) => ({ name: c.name, slug: c.slug }))} />
        </Suspense>
      </div>
      <MiniCart
        rules={{
          // A cidade só é escolhida no carrinho; aqui basta saber se alguma tem taxa.
          deliveryFee: Math.max(0, ...cities.map((c) => c.fee ?? 0)),
          freeShippingMin: settings.freeShippingMin,
          discountMin: settings.discountMin,
          discountPercent: settings.discountPercent,
        }}
      />
    </header>
  );
}
