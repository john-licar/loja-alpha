import Link from "next/link";
import { Eye, EyeOff, Pencil, Plus, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { money, storeLabel } from "@/lib/format";
import { coverImage, parseColors } from "@/lib/options";
import { toggleProduct } from "../../actions";
import { categoryIcon } from "@/components/icons";
import { sheetChanges, sheetReport } from "@/lib/planilha";
import { SheetPanel } from "./sheet-panel";

const when = (d: Date | string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

type SP = { q?: string; tipo?: string; salvo?: string };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const [all, sheet] = await Promise.all([
    prisma.product.findMany({ include: { category: true }, orderBy: { updatedAt: "desc" } }),
    prisma.sheetSync.findUnique({ where: { id: 1 } }),
  ]);
  const list = all.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (sp.tipo === "loja" ? p.kind === "OWN" : sp.tipo === "parceiros" ? p.kind === "AFFILIATE" : true),
  );

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Produtos</h1>
          <p className="num">{all.length} cadastrados · {all.filter((p) => p.active).length} visíveis na loja</p>
        </div>
        <Link href="/admin/produtos/novo" className="btn btn-primary">
          <Plus aria-hidden="true" /> Novo produto
        </Link>
      </div>

      {sp.salvo && (
        <div className="alert alert-ok" role="status">
          “{sp.salvo}” foi salvo.
        </div>
      )}

      {sheet?.docId && (
        <SheetPanel
          on={sheet.on}
          okAt={sheet.okAt ? when(sheet.okAt) : ""}
          error={sheet.error}
          {...sheetReport(sheet.report)}
          changes={sheetChanges(sheet.changes).map((c) => ({ ...c, at: when(c.at) }))}
        />
      )}

      <form className="adm-filters">
        <input type="search" name="q" defaultValue={sp.q} placeholder="Buscar pelo nome" aria-label="Buscar produto" />
        <div className="pills">
          {[
            ["", "Todos"],
            ["loja", "Próprios"],
            ["parceiros", "Afiliados"],
          ].map(([v, l]) => (
            <Link key={v} className="pill" href={`/admin/produtos${v ? `?tipo=${v}` : ""}`} aria-current={(sp.tipo ?? "") === v}>
              {l}
            </Link>
          ))}
        </div>
      </form>

      <section className="panel">
        {list.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Tipo</th>
                  <th>Preço</th>
                  <th>Estoque / cliques</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const img = coverImage(p);
                  const Icon = categoryIcon(p.category?.slug);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="name-cell">
                          <span className="thumb">
                            {img ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={img} alt="" />
                            ) : (
                              <span className="ph"><Icon aria-hidden="true" /></span>
                            )}
                          </span>
                          <span>
                            <Link href={`/admin/produtos/${p.id}`}>{p.name}</Link>
                            <div className="muted" style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}>
                              {p.category?.name ?? "Sem categoria"}
                              {p.sheetKey && <> · Planilha</>}
                              {parseColors(p.colors).length > 0 && <> · {parseColors(p.colors).length} {parseColors(p.colors).length === 1 ? "cor" : "cores"}</>}
                              {p.featured && (
                                <>
                                  · <Star aria-hidden="true" style={{ width: 12, height: 12, color: "var(--amber)" }} /> Destaque
                                </>
                              )}
                            </div>
                          </span>
                        </div>
                      </td>
                      <td>
                        {p.kind === "AFFILIATE" ? (
                          <span className="chip chip-muted">Afiliado · {storeLabel(p.affiliateStore)}</span>
                        ) : (
                          <span className="chip chip-own">Próprio</span>
                        )}
                      </td>
                      <td className="num">{money(p.price)}</td>
                      <td className="num">
                        {p.kind === "AFFILIATE" ? `${p.clicks} cliques` : p.stock === null ? "Sob encomenda" : p.stock === 0 ? <span style={{ color: "var(--red-press)", fontWeight: 600 }}>Esgotado</span> : `${p.stock} un.`}
                      </td>
                      <td>
                        <span className={`status status-${p.active ? "on" : "off"}`}>{p.active ? "Visível" : "Oculto"}</span>
                      </td>
                      <td>
                        <div className="actions">
                          <form action={toggleProduct}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="btn btn-ghost btn-sm" aria-label={p.active ? `Ocultar ${p.name}` : `Mostrar ${p.name}`} title={p.active ? "Ocultar da loja" : "Mostrar na loja"}>
                              {p.active ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                            </button>
                          </form>
                          <Link href={`/admin/produtos/${p.id}`} className="btn btn-outline btn-sm">
                            <Pencil aria-hidden="true" /> Editar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel-body muted">Nenhum produto encontrado.</div>
        )}
      </section>
    </>
  );
}
