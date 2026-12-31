import Link from "next/link";
import { Check, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { money, ORDER_STATUS, prettyPhone } from "@/lib/format";
import { deleteOrder, saveShipInfo, setPaid, setShipping, updateOrder } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { WhatsAppIcon } from "@/components/icons";
import { choiceText, PHOTO_URL, type Choice } from "@/lib/options";
import { PICKUP } from "@/lib/delivery";
import { CARRIERS } from "@/lib/pedido-types";
import { shipInfo } from "@/lib/pedido";
import { storeDay } from "@/lib/day";
import { isPix, PAY_HOURS, pixPayload } from "@/lib/pix";
import { getSettings } from "@/lib/settings";
import { AutoSubmitSelect } from "../auto-submit-select";

type Item = Choice & { name: string; qty: number; price: number };

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const s = await getSettings();
  const orders = await prisma.order.findMany({ where: status ? { status } : {}, orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Pedidos</h1>
          <p>Pedidos enviados pelo site. Confira o Pix no app do banco e toque em Marcar pago: o pedido fica confirmado, o estoque baixa e a tela do cliente muda sozinha. Mude a situação para Em produção, Enviado e Entregue: o cliente acompanha em Minhas compras. Ao cancelar, o estoque volta.</p>
        </div>
      </div>

      <div className="pills">
        <Link className="pill" href="/admin/pedidos" aria-current={!status}>Todos</Link>
        {Object.entries(ORDER_STATUS).map(([k, v]) => (
          <Link key={k} className="pill" href={`/admin/pedidos?status=${k}`} aria-current={status === k}>
            {v}
          </Link>
        ))}
      </div>

      <section className="panel">
        {orders.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente e endereço</th>
                  <th>Itens</th>
                  <th>Total</th>
                  <th>Situação</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  let items: Item[] = [];
                  try { items = JSON.parse(o.items); } catch {}
                  const wa = `https://wa.me/${o.phone.length <= 11 ? "55" + o.phone : o.phone}`;
                  const paidMsg = encodeURIComponent(`Olá, ${o.customerName.split(" ")[0]}! Recebemos o pagamento do pedido #${o.code}, no valor de ${money(o.total)}. Seu pedido está confirmado e já vamos preparar.`);
                  const pix = s.pixKey && isPix(o.payment) && o.total > 0 ? pixPayload({ key: s.pixKey, name: s.pixName, city: s.pixCity, cents: o.total, txid: o.code }) : "";
                  const chargeMsg = encodeURIComponent(`Olá, ${o.customerName.split(" ")[0]}! O total do pedido #${o.code} é ${money(o.total)}${o.shipping ? `, com ${money(o.shipping)} de entrega` : ""}.${pix ? ` Pix copia e cola:\n\n${pix}\n\n` : " "}Depois de pagar, envie o comprovante aqui.`);
                  const ship = shipInfo(o);
                  const pickup = o.delivery === PICKUP;
                  const sentMsg = encodeURIComponent(`Olá, ${o.customerName.split(" ")[0]}! ${pickup ? `Seu pedido #${o.code} está pronto. Já pode retirar na loja.` : `Seu pedido #${o.code} está a caminho.${ship.carrier ? ` Envio: ${ship.carrier}.` : ""}${ship.due ? ` Chega até ${ship.due}.` : ""}${ship.code ? ` Código de rastreio: ${ship.code}.` : ""}${ship.url ? ` Rastrear: ${ship.url}` : ""}`}`);
                  const late = !o.paid && o.status === "NOVO" && Date.now() - o.createdAt.getTime() > PAY_HOURS * 3600_000;
                  return (
                    <tr key={o.id}>
                      <td className="num" style={{ whiteSpace: "nowrap" }}>
                        <strong>#{o.code}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>{o.createdAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</div>
                      </td>
                      <td style={{ minWidth: 220 }}>
                        <strong>{o.customerName}</strong>
                        <div style={{ fontSize: 13 }}>
                          <a href={wa} target="_blank" rel="noopener" style={{ color: "var(--green)", fontWeight: 600, display: "inline-flex", gap: 4, alignItems: "center" }}>
                            <WhatsAppIcon width={14} height={14} /> {prettyPhone(o.phone)}
                          </a>
                        </div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {o.delivery === PICKUP ? <strong>Retirada na loja</strong> : <>{o.address}, {o.neighborhood}, {o.city}</>}
                          {o.reference && ` · Ref.: ${o.reference}`}
                        </div>
                        <div className="muted" style={{ fontSize: 12 }}>Pagamento: {o.payment}</div>
                        {o.notes && <div style={{ fontSize: 12, marginTop: 2 }}>Obs.: {o.notes}</div>}
                      </td>
                      <td style={{ minWidth: 180 }}>
                        <ul className="order-items">
                          {items.map((i, idx) => (
                            <li key={idx} className="num">
                              {i.qty}x {i.name}
                              {choiceText(i) && <div className="line-opt">{choiceText(i)}</div>}
                              {i.photo && PHOTO_URL.test(i.photo) && (
                                <a href={i.photo} target="_blank" rel="noopener" className="line-photo">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={i.photo} alt="" /> Foto do cliente
                                </a>
                              )}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="num" style={{ whiteSpace: "nowrap" }}>
                        <strong>{money(o.total)}</strong>
                        {o.discount > 0 && <div className="muted" style={{ fontSize: 12 }}>-{money(o.discount)} {o.couponCode ? `cupom ${o.couponCode}` : "desc."}</div>}
                        {o.shipping > 0 && <div className="muted" style={{ fontSize: 12 }}>com {money(o.shipping)} de entrega</div>}
                        {o.shippingPending && (
                          <form action={setShipping} style={{ marginTop: 6, display: "grid", gap: 6 }}>
                            <input type="hidden" name="id" value={o.id} />
                            <label className="field">
                              <span style={{ fontSize: 12 }}>Falta o frete (R$)</span>
                              <input name="shipping" inputMode="decimal" placeholder="20,00" required style={{ width: 110 }} />
                            </label>
                            <button className="btn btn-outline btn-sm" style={{ justifySelf: "start" }}>Somar frete</button>
                          </form>
                        )}
                        {!o.shippingPending && <form action={setPaid} style={{ marginTop: 6 }}>
                          <input type="hidden" name="id" value={o.id} />
                          <input type="hidden" name="paid" value={o.paid ? "0" : "1"} />
                          <button className={`btn btn-outline btn-sm${o.paid ? " is-paid" : ""}`} aria-pressed={o.paid} aria-label={`Pedido ${o.code} pago`}>
                            {o.paid ? <><Check aria-hidden="true" /> Pago</> : "Marcar pago"}
                          </button>
                        </form>}
                        {!o.paid && !o.shippingPending && o.status === "NOVO" && (
                          <a href={`${wa}?text=${chargeMsg}`} target="_blank" rel="noopener" style={{ color: "var(--green)", fontWeight: 600, fontSize: 13, display: "inline-block", marginTop: 6 }}>
                            Enviar valor ao cliente
                          </a>
                        )}
                        {o.paid && o.status === "CONFIRMADO" && (
                          <a href={`${wa}?text=${paidMsg}`} target="_blank" rel="noopener" style={{ color: "var(--green)", fontWeight: 600, fontSize: 13, display: "inline-block", marginTop: 6 }}>
                            Avisar o cliente
                          </a>
                        )}
                        {!o.paid && o.claimedAt && o.status === "NOVO" && (
                          <div style={{ marginTop: 6, whiteSpace: "normal", maxWidth: 170 }}>
                            <span className="status status-CONFIRMADO">Cliente avisou que pagou</span>
                            <div className="muted" style={{ fontSize: 12 }}>{o.claimedAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}. Confira no banco.</div>
                          </div>
                        )}
                        {late && <div style={{ marginTop: 6 }}><span className="status status-CONFIRMADO">Sem pagamento há mais de {PAY_HOURS} h</span></div>}
                      </td>
                      <td>
                        <form action={updateOrder}>
                          <input type="hidden" name="id" value={o.id} />
                          <AutoSubmitSelect key={o.status} name="status" defaultValue={o.status} label={`Situação do pedido ${o.code}`}>
                            {Object.entries(ORDER_STATUS).map(([k, v]) => (
                              <option key={k} value={k}>{k === "SAIU" && o.delivery === PICKUP ? "Pronto para retirada" : v}</option>
                            ))}
                          </AutoSubmitSelect>
                        </form>
                        {o.status === "SAIU" && (
                          <a href={`${wa}?text=${sentMsg}`} target="_blank" rel="noopener" style={{ color: "var(--green)", fontWeight: 600, fontSize: 13, display: "inline-block", marginTop: 6 }}>
                            {pickup ? "Avisar que está pronto" : "Avisar o envio"}
                          </a>
                        )}
                        {o.status !== "CANCELADO" && (
                          <details className="ship-edit">
                            <summary>{ship.due || ship.carrier || o.tracking ? [ship.due && `Até ${ship.due}`, !pickup && ship.carrier, o.tracking && "com rastreio"].filter(Boolean).join(" · ") : pickup ? "Informar previsão" : "Informar prazo e rastreio"}</summary>
                            <form action={saveShipInfo} key={`${o.dueDay}|${o.carrier}|${o.tracking}`}>
                              <input type="hidden" name="id" value={o.id} />
                              <label className="field"><span>{pickup ? "Pronto até" : "Chega até"}</span><input type="date" name="dueDay" defaultValue={o.dueDay} min={storeDay(o.createdAt)} /></label>
                              {!pickup && (
                                <>
                                  <label className="field"><span>Quem entrega</span>
                                    <select name="carrier" defaultValue={o.carrier}>
                                      <option value="">Não informar</option>
                                      {CARRIERS.map((c) => <option key={c}>{c}</option>)}
                                    </select>
                                  </label>
                                  <label className="field"><span>Código ou link de rastreio</span><input name="tracking" defaultValue={o.tracking} maxLength={300} autoComplete="off" /></label>
                                </>
                              )}
                              <button className="btn btn-outline btn-sm">Salvar</button>
                            </form>
                          </details>
                        )}
                      </td>
                      <td>
                        <form action={deleteOrder} className="actions">
                          <input type="hidden" name="id" value={o.id} />
                          <ConfirmButton ariaLabel={`Excluir pedido ${o.code}`} confirmLabel="Excluir?">
                            <Trash2 aria-hidden="true" />
                          </ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-body muted">{status ? "Nenhum pedido nesta situação." : "Nenhum pedido ainda."}</p>
        )}
      </section>
    </>
  );
}
