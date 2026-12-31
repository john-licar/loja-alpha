"use client";

import Link from "@/components/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronRight, CircleAlert, ReceiptText, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart";
import { QtyStepper } from "@/components/qty-stepper";
import { ProductImage } from "@/components/product-image";
import { useBusy, useGo } from "@/components/loading";
import { money } from "@/lib/format";
import { choiceText, lineKey } from "@/lib/options";
import { computeTotals, type CouponRule, type PricingRules } from "@/lib/pricing";
import { findCity, PICKUP, type City } from "@/lib/delivery";
import { checkCoupon } from "@/app/actions/coupon";
import { isPix } from "@/lib/pix";
import { createOrder, type OrderInput } from "@/app/actions/order";

type Fields = Omit<OrderInput, "items" | "coupon">;
const FORM_KEY = "alphastore.checkout.v1";
const OTHER = "__outra";

type Props = { rules: Omit<PricingRules, "deliveryFee">; cities: City[]; otherCities: boolean; pickup: boolean; storeAddress: string; payments: string[]; pixOn: boolean };

export function CartView({ rules, cities, otherCities, pickup, storeAddress, payments, pixOn }: Props) {
  const { items, subtotal, count, setQty, remove, clear, ready } = useCart();
  const [form, setForm] = useState<Fields>({
    delivery: "ENTREGA",
    customerName: "",
    phone: "",
    address: "",
    neighborhood: "",
    city: cities[0]?.name ?? "",
    reference: "",
    payment: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [error, setError] = useState("");
  const [other, setOther] = useState(false); // cidade fora da lista, escrita pelo cliente
  const formBox = useRef<HTMLFormElement>(null);
  const goToError = useRef(false);
  // O botão de enviar fica longe do formulário no celular: leva o cliente ao primeiro campo que falta.
  useEffect(() => {
    if (!goToError.current) return;
    goToError.current = false;
    const el = formBox.current?.querySelector<HTMLElement>(".form [aria-invalid=true]");
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  }, [errors]);
  const go = useGo();
  const [sent, setSent] = useState(false); // pedido feito, abrindo a tela dele
  const [pending, start] = useTransition();
  useBusy(pending, "Preparando seu pedido");

  // Lembra os dados do cliente neste aparelho para o próximo pedido.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FORM_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const listed = findCity(cities, saved.city ?? "");
      if (listed) saved.city = listed.name;
      else if (otherCities && saved.city) setOther(true);
      else delete saved.city;
      if (saved.delivery !== PICKUP || !pickup) saved.delivery = "ENTREGA";
      setForm((f) => ({ ...f, ...saved, notes: "", payment: "" }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Com uma única forma de pagamento não há o que escolher.
  const payment = payments.length === 1 ? payments[0] : form.payment;
  const collecting = form.delivery === PICKUP;
  const fee = collecting ? 0 : (findCity(cities, form.city)?.fee ?? null);
  const payingPix = pixOn && isPix(payment) && fee !== null;

  const [coupon, setCoupon] = useState<CouponRule | null>(null);
  const [couponText, setCouponText] = useState("");
  const [couponError, setCouponError] = useState("");
  const [checking, startCheck] = useTransition();
  const applyCoupon = () =>
    startCheck(async () => {
      const r = await checkCoupon(couponText, subtotal);
      setCouponError("error" in r ? r.error : "");
      if ("rule" in r) setCoupon(r.rule);
    });

  const t = computeTotals(subtotal, { ...rules, deliveryFee: fee }, coupon);
  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await createOrder({ ...form, payment, coupon: coupon?.code, items: items.map(({ id, qty, color, size, text, font, photo }) => ({ id, qty, color, size, text, font, photo })) });
      if (!res.ok) {
        setError(res.error);
        goToError.current = !!res.fields;
        setErrors(res.fields ?? {});
        return;
      }
      try {
        const { delivery, customerName, phone, address, neighborhood, city, reference } = form;
        localStorage.setItem(FORM_KEY, JSON.stringify({ delivery, customerName, phone, address, neighborhood, city, reference }));
      } catch {}
      setSent(true);
      clear();
      // Com o QR Code o cliente paga na tela do pedido. Sem ele, o WhatsApp abre em outra guia (no celular, no aplicativo)
      // e a loja continua aberta. Se o navegador bloquear a guia, a tela do pedido tem o botão.
      if (!res.pix) window.open(res.waUrl, "_blank")?.focus();
      go(res.url);
    });
  }

  if (sent) return <div style={{ minHeight: "70vh" }} />;

  if (ready && items.length === 0) {
    return (
      <div className="wrap" style={{ paddingBlock: "24px 56px" }}>
        <div className="empty">
          <ShoppingCart aria-hidden="true" />
          <h1 style={{ fontSize: 20 }}>Seu carrinho está vazio</h1>
          <p>Adicione produtos da AlphaStore para fazer seu pedido.</p>
          <Link href="/busca" className="btn btn-primary">
            Ver produtos
          </Link>
          <Link href="/compras" className="last-order">
            <ReceiptText aria-hidden="true" /> Ver minhas compras <ChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const freeProgress = rules.freeShippingMin > 0 ? Math.min(100, (subtotal / rules.freeShippingMin) * 100) : 100;

  return (
    <form className="wrap cart-page" onSubmit={submit} noValidate ref={formBox}>
      <div style={{ display: "grid", gap: 16 }}>
        <section className="panel" aria-labelledby="h-cart">
          <div className="panel-head">
            <h1 id="h-cart">
              Carrinho <span className="muted num" style={{ fontWeight: 400 }}>({count} {count === 1 ? "item" : "itens"})</span>
            </h1>
          </div>
          {items.map((i) => (
            <div className="line" key={lineKey(i)}>
              <Link href={`/produto/${i.slug}`} className="line-img" aria-hidden="true" tabIndex={-1}>
                <ProductImage src={i.image} alt={i.name} />
              </Link>
              <div>
                <Link href={`/produto/${i.slug}`} className="line-name">
                  {i.name}
                </Link>
                {choiceText(i) && <div className="line-opt">{choiceText(i)}</div>}
                {i.photo && (
                  <a href={i.photo} target="_blank" rel="noopener" className="line-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.photo} alt="" /> Sua foto
                  </a>
                )}
                <div className="line-ctrl">
                  <QtyStepper small value={i.qty} max={i.maxQty ?? 999} onChange={(n) => setQty(lineKey(i), n)} label={`Quantidade de ${i.name} ${choiceText(i)}`.trim()} />
                  <button type="button" className="link-btn" onClick={() => remove(lineKey(i))}>
                    <Trash2 aria-hidden="true" style={{ width: 14, height: 14, verticalAlign: -2, marginRight: 4 }} />
                    Remover
                  </button>
                </div>
              </div>
              <div className="line-price num">
                {money(i.price * i.qty)}
                {i.qty > 1 && <small>{money(i.price)} cada</small>}
              </div>
            </div>
          ))}
        </section>

        <section className="panel" aria-labelledby="h-deliv">
          <div className="panel-head">
            <h2 id="h-deliv">{collecting ? "Dados para retirada" : "Dados para entrega"}</h2>
          </div>
          <div className="panel-body form">
            {pickup && (
              <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                <span>Como quer receber?</span>
                <div className="radios">
                  {[["ENTREGA", "Receber em casa"], [PICKUP, "Retirar na loja"]].map(([v, label]) => (
                    <label className="radio" key={v}>
                      <input type="radio" name="delivery" value={v} checked={form.delivery === v} onChange={set("delivery")} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                {collecting && <small>Sem taxa. {storeAddress ? `Endereço: ${storeAddress}.` : "O endereço é informado pelo WhatsApp."} Venha buscar quando a loja avisar que está pronto.</small>}
              </fieldset>
            )}
            <div className="form-row">
              <Field label="Nome completo" error={errors.customerName}>
                <input value={form.customerName} onChange={set("customerName")} autoComplete="name" aria-invalid={!!errors.customerName} />
              </Field>
              <Field label="WhatsApp" error={errors.phone}>
                <input value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="(98) 9 0000-0000" aria-invalid={!!errors.phone} />
              </Field>
            </div>
            {!collecting && (
            <>
            <Field label="Rua e número" error={errors.address}>
              <input value={form.address} onChange={set("address")} autoComplete="street-address" placeholder="Ex.: Rua Grande, 120" aria-invalid={!!errors.address} />
            </Field>
            <div className="form-row">
              <Field label="Bairro" error={errors.neighborhood}>
                <input value={form.neighborhood} onChange={set("neighborhood")} aria-invalid={!!errors.neighborhood} />
              </Field>
              <Field label="Cidade" error={errors.city}>
                <select
                  value={other ? OTHER : form.city}
                  aria-invalid={!!errors.city && !other}
                  onChange={(e) => {
                    const v = e.target.value;
                    setOther(v === OTHER);
                    setForm((f) => ({ ...f, city: v === OTHER ? "" : v }));
                    setErrors((x) => ({ ...x, city: undefined }));
                  }}
                >
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.fee === null ? "frete a combinar" : c.fee ? money(c.fee) : "grátis"})
                    </option>
                  ))}
                  {otherCities && <option value={OTHER}>Outra cidade</option>}
                </select>
              </Field>
            </div>
            {other && (
              <Field label="Qual cidade?" error={errors.city}>
                <input value={form.city} onChange={set("city")} maxLength={80} placeholder="Ex.: Zé Doca" aria-invalid={!!errors.city} />
              </Field>
            )}
            {fee === null && <p className="muted" style={{ fontSize: 13 }}>A loja calcula o frete para essa cidade e manda o valor total pelo WhatsApp antes de você pagar.</p>}
            <Field label="Ponto de referência" optional>
              <input value={form.reference} onChange={set("reference")} placeholder="Ex.: perto da praça" />
            </Field>
            </>
            )}
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              {payments.length === 1 ? (
                <span>Pagamento: {payments[0]}</span>
              ) : (
                <>
                  <span>Como prefere pagar?</span>
                  <div className="radios">
                    {payments.map((p) => (
                      <label className="radio" key={p}>
                        <input type="radio" name="payment" value={p} checked={form.payment === p} onChange={set("payment")} aria-invalid={!!errors.payment} />
                        <span>{p}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}
              {errors.payment ? <small style={{ color: "var(--red-press)" }}>{errors.payment}</small> : <small>{payingPix ? "O QR Code e o copia e cola aparecem assim que você fechar o pedido." : fee === null ? "Você paga depois que a loja informar o frete pelo WhatsApp." : "O pagamento é combinado com a loja pelo WhatsApp."}</small>}
            </fieldset>
            <Field label="Observações" optional>
              <textarea value={form.notes} onChange={set("notes")} placeholder="Nome para a personalização, cor, tamanho, horário para entrega..." />
            </Field>
          </div>
        </section>
      </div>

      <aside className="panel summary" aria-labelledby="h-sum">
        <div className="panel-head">
          <h2 id="h-sum">Resumo do pedido</h2>
        </div>
        <div className="panel-body" style={{ display: "grid", gap: 4 }}>
          <div className="sum-row">
            <span>Produtos ({count})</span>
            <span className="num">{money(t.subtotal)}</span>
          </div>
          {t.discount > 0 && (
            <div className="sum-row">
              <span>{t.byCoupon ? `Cupom ${coupon!.code}` : `Desconto (${rules.discountPercent}%)`}</span>
              <span className="num free">-{money(t.discount)}</span>
            </div>
          )}
          <div className="sum-row">
            <span>{collecting ? "Retirada na loja" : t.freeByCoupon ? `Entrega (cupom ${coupon!.code})` : "Entrega"}</span>
            {t.shippingPending ? <span>A combinar</span> : t.shipping ? <span className="num">{money(t.shipping)}</span> : <span className="free">Grátis</span>}
          </div>
          {t.missingForFreeShipping > 0 && (
            <div className="progress">
              <span>
                Faltam <strong className="num">{money(t.missingForFreeShipping)}</strong> para a entrega grátis
              </span>
              <div className="progress-bar" aria-hidden="true">
                <span style={{ width: `${freeProgress}%` }} />
              </div>
            </div>
          )}
          {t.missingForDiscount > 0 && (
            <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              Faltam <strong className="num">{money(t.missingForDiscount)}</strong> para ganhar {rules.discountPercent}% de desconto.
            </p>
          )}
          {coupon ? (
            <div className="coupon-on">
              <span>
                Cupom <strong>{coupon.code}</strong>
                {!t.byCoupon && !t.freeByCoupon && (
                  <small>
                    {subtotal < coupon.minSubtotal ? `Vale para compras a partir de ${money(coupon.minSubtotal)}.` : coupon.kind === "SHIPPING" ? (t.shippingPending ? "Vale só para as cidades com taxa definida." : "Seu pedido já não tem taxa de entrega.") : "O desconto da loja já é maior; ele foi mantido."}
                  </small>
                )}
              </span>
              <button type="button" className="link-btn" onClick={() => { setCoupon(null); setCouponText(""); setError(""); }}>
                Remover
              </button>
            </div>
          ) : (
            <div className="coupon">
              <label className="field">
                <span>Cupom de desconto <em>(opcional)</em></span>
                <input
                  value={couponText}
                  maxLength={20}
                  autoCapitalize="characters"
                  autoComplete="off"
                  aria-invalid={!!couponError}
                  onChange={(e) => { setCouponText(e.target.value); setCouponError(""); }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault(); // Enter aqui aplica o cupom, não envia o pedido
                    if (couponText.trim() && !checking) applyCoupon();
                  }}
                />
              </label>
              <button type="button" className="btn btn-outline" onClick={applyCoupon} disabled={checking || !couponText.trim()}>
                {checking ? "Conferindo" : "Aplicar"}
              </button>
              {couponError && <small role="alert">{couponError}</small>}
            </div>
          )}
          <div className="sum-row total">
            <span>{t.shippingPending ? "Total sem a entrega" : "Total"}</span>
            <span className="num">{money(t.total)}</span>
          </div>

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginTop: 8 }}>
              <CircleAlert aria-hidden="true" />
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 12 }} disabled={pending || !ready || !items.length}>
            {pending ? "Preparando pedido..." : payingPix ? "Fechar pedido e pagar com Pix" : "Fechar pedido"}
          </button>
          <p className="muted" style={{ fontSize: 12, textAlign: "center", marginTop: 6 }}>
            {payingPix ? "O Pix vai direto para a conta da loja." : "O WhatsApp abre com o seu pedido, e a loja continua aberta aqui."}{" "}
            <Link href="/trocas" style={{ textDecoration: "underline" }}>Trocas, devoluções e garantia</Link>
          </p>
        </div>
      </aside>
    </form>
  );
}

function Field({ label, error, optional, children }: { label: string; error?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="field">
      <span>
        {label} {optional && <em>(opcional)</em>}
      </span>
      {children}
      {error && <small style={{ color: "var(--red-press)" }}>{error}</small>}
    </label>
  );
}
