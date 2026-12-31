import Link from "@/components/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cityList, freeCity } from "@/lib/delivery";
import { ProductCard } from "@/components/product-card";
import { SortSelect } from "@/components/sort-select";
import { AnaButton } from "@/components/ana-link";
import { searchProducts } from "@/lib/search";

export const dynamic = "force-dynamic";

type SP = { q?: string; categoria?: string; tipo?: string; ordem?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  return { title: sp.q ? `Busca: ${sp.q}` : "Produtos" };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const tipo = sp.tipo === "loja" || sp.tipo === "parceiros" || sp.tipo === "ofertas" ? sp.tipo : "";
  const ordem = sp.ordem ?? "";

  const [s, categories, all] = await Promise.all([
    getSettings(),
    prisma.category.findMany({ orderBy: { position: "asc" } }),
    prisma.product.findMany({ where: { active: true }, include: { category: true }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }] }),
  ]);

  const found = q ? searchProducts(all, q) : { exact: all, similar: [] };
  const matchesQ = found.exact.length ? found.exact : found.similar;
  const matchesTipo = matchesQ.filter((p) => (tipo === "loja" ? p.kind === "OWN" : tipo === "parceiros" ? p.kind === "AFFILIATE" : tipo === "ofertas" ? !!p.comparePrice && p.comparePrice > p.price : true));
  let list = matchesTipo.filter((p) => (sp.categoria ? p.category?.slug === sp.categoria : true));

  if (ordem === "menor") list = [...list].sort((a, b) => a.price - b.price);
  if (ordem === "maior") list = [...list].sort((a, b) => b.price - a.price);
  if (ordem === "recentes") list = [...list].sort((a, b) => +b.createdAt - +a.createdAt);

  const cat = categories.find((c) => c.slug === sp.categoria);
  const title = q ? `“${q}”` : cat ? cat.name : tipo === "ofertas" ? "Ofertas" : tipo === "parceiros" ? "Ofertas de parceiros" : tipo === "loja" ? "Produtos AlphaStore" : "Todos os produtos";

  const href = (patch: Partial<SP>) => {
    const next = { q, categoria: sp.categoria ?? "", tipo, ordem, ...patch };
    const u = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && u.set(k, v));
    const str = u.toString();
    return str ? `/busca?${str}` : "/busca";
  };

  const countByCat = (slug: string) => matchesTipo.filter((p) => p.category?.slug === slug).length;
  const freeIn = freeCity(cityList(s));

  return (
    <div className="wrap results">
      <aside className="filters">
        <div>
          <h1>{title}</h1>
          <p className="muted num" style={{ fontSize: 14 }}>
            {list.length} {list.length === 1 ? "resultado" : "resultados"}
          </p>
        </div>
        <div className="f-group">
          <h2>Vendido por</h2>
          <ul>
            <li><Link href={href({ tipo: "" })} aria-current={tipo === ""}>Todos</Link></li>
            <li><Link href={href({ tipo: "loja" })} aria-current={tipo === "loja"}>AlphaStore</Link></li>
            <li><Link href={href({ tipo: "parceiros" })} aria-current={tipo === "parceiros"}>Lojas parceiras</Link></li>
          </ul>
        </div>
        <div className="f-group">
          <h2>Categorias</h2>
          <ul>
            <li><Link href={href({ categoria: "" })} aria-current={!sp.categoria}>Todas</Link></li>
            {categories.map((c) => {
              const n = countByCat(c.slug);
              if (!n && sp.categoria !== c.slug) return null;
              return (
                <li key={c.id}>
                  <Link href={href({ categoria: c.slug })} aria-current={sp.categoria === c.slug}>
                    {c.name} <span className="count num">({n})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      <section aria-label="Resultados">
        <div className="toolbar">
          <div className="pills only-mobile-flex">
            <Link className="pill" href={href({ tipo: "" })} aria-current={tipo === ""}>Todos</Link>
            <Link className="pill" href={href({ tipo: "loja" })} aria-current={tipo === "loja"}>AlphaStore</Link>
            <Link className="pill" href={href({ tipo: "parceiros" })} aria-current={tipo === "parceiros"}>Parceiros</Link>
            {categories.map((c) => (
              <Link key={c.id} className="pill" href={href({ categoria: sp.categoria === c.slug ? "" : c.slug })} aria-current={sp.categoria === c.slug}>
                {c.name}
              </Link>
            ))}
          </div>
          <Suspense>
            <SortSelect value={ordem} />
          </Suspense>
        </div>

        {list.length > 0 && found.similar.length > 0 && (
          <p className="similar">Não achamos exatamente “{q}”. Veja produtos parecidos:</p>
        )}
        {list.length ? (
          <div className="grid grid-4">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} freeIn={freeIn} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <SearchX aria-hidden="true" />
            <h2>Nenhum produto encontrado</h2>
            <p>
              {q ? <>Não achamos nada para “{q}”. Tente outra palavra ou </> : <>Não há produtos aqui ainda. </>}
              fale com a Ana: podemos produzir sob encomenda.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <Link href="/busca" className="btn btn-outline">Ver todos os produtos</Link>
              <AnaButton className="btn btn-primary" text={`Vocês fazem ${q || "produtos personalizados"}?`}>
                Perguntar para a Ana
              </AnaButton>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
