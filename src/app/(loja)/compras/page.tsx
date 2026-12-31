import type { Metadata } from "next";
import { ChevronRight, PackageSearch } from "lucide-react";
import Link from "@/components/link";
import { myTokens } from "@/lib/compras";
import { findOrderViews } from "@/lib/pedido";
import { pedidoWords, WAITING } from "@/lib/pedido-types";
import { money, prettyPhone } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { MigrateLast } from "./migrate-last";

export const metadata: Metadata = { title: "Minhas compras", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ComprasPage() {
  const [orders, s] = await Promise.all([findOrderViews(await myTokens()), getSettings()]);
  return (
    <div className="page-narrow">
      <div className="page-intro">
        <h1>Minhas compras</h1>
        {orders.length > 0 && <p>Pedidos feitos neste aparelho.</p>}
      </div>
      <MigrateLast known={orders.map((o) => o.token)} />
      {orders.length ? (
        <ul className="buys">
          {orders.map(({ token, view: v, image }) => {
            const tone = v.state === "cancelado" ? "off" : v.state === "entregue" ? "on" : WAITING.includes(v.state) ? "wait" : "go";
            const more = v.items.length - 1;
            return (
              <li key={token} className="panel">
                <Link href={`/pedido/${token}`}>
                  <span className="line-img">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {image ? <img src={image} alt="" loading="lazy" /> : <PackageSearch aria-hidden="true" />}
                  </span>
                  <span className="buy-main">
                    <strong className={`buy-${tone}`}>{pedidoWords(v).title}</strong>
                    {v.envio.due && !["entregue", "cancelado"].includes(v.state) && <span>{v.pickup ? "Pronto até" : "Chega até"} {v.envio.due}</span>}
                    <span className="buy-name">
                      {v.items[0] ? `${v.items[0].qty}x ${v.items[0].name}` : "Pedido"}
                      {more > 0 && ` e mais ${more} ${more === 1 ? "item" : "itens"}`}
                    </span>
                    <small className="num">Pedido #{v.code} · {v.createdOn} · {money(v.total)}</small>
                  </span>
                  <ChevronRight aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="empty">
          <PackageSearch aria-hidden="true" />
          <h2>Nenhuma compra por aqui ainda</h2>
          <p>Quando você fizer um pedido neste aparelho, ele aparece aqui com o pagamento, a produção e a entrega.</p>
          <Link href="/busca" className="btn btn-primary">Ver produtos</Link>
        </div>
      )}
      <p className="muted" style={{ fontSize: 13 }}>
        A lista fica guardada neste navegador. Se você limpar os dados dele ou trocar de aparelho, peça o link do pedido à loja no WhatsApp{" "}
        <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener" style={{ textDecoration: "underline" }}>{prettyPhone(s.whatsapp)}</a>.
      </p>
    </div>
  );
}