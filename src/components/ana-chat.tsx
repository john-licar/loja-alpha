"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, RotateCcw, Send, ShoppingCart, X } from "lucide-react";
import { money } from "@/lib/format";
import type { Choice } from "@/lib/options";
import type { AnaCard, AnaReply } from "@/lib/ana-types";
import { ANA_EVENT, AnaAvatar } from "./ana-link";
import { useCart } from "./cart";
import { track } from "./track";
import { WhatsAppIcon } from "./icons";
import { PixBox } from "./pix-box";
import { ProductImage } from "./product-image";

type Msg = { role: "user" | "assistant"; text: string; extra?: AnaReply; failed?: boolean };

const KEY = "alphastore.ana.v1";
const HELLO: Msg = { role: "assistant", text: "Oi! Eu sou a Ana, assistente virtual da AlphaStore. Posso indicar produtos, montar seu carrinho e deixar o pedido pronto para o WhatsApp. O que você procura?" };
const IDEAS = ["Quero uma caneca com foto", "Vocês entregam na minha cidade?", "Lembrancinhas para festa", "Quero finalizar meu pedido"];

const cartItem = (c: AnaCard, choice: Choice = {}) => ({ ...choice, id: c.id, slug: c.slug, name: c.name, price: c.price, image: c.image, maxQty: c.maxQty });

export function AnaChat() {
  const path = usePathname();
  const { items, count, put, add, clear } = useCart();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([HELLO]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [showFab, setShowFab] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const fab = useRef<HTMLButtonElement>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) setMsgs(JSON.parse(raw));
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(msgs));
    } catch {}
  }, [msgs]);

  const send = useCallback(
    async (text: string) => {
      const t = text.trim();
      if (!t || busy) return;
      const next: Msg[] = [...msgs.filter((m) => !m.failed), { role: "user", text: t }];
      setMsgs(next);
      setDraft("");
      setBusy(true);
      try {
        const res = await fetch("/api/ana", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next.map(({ role, text }) => ({ role, text })), cart: items.map(({ id, qty, color, size, text, font, photo }) => ({ id, qty, color, size, text, font, photo })) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        const r = data as AnaReply;
        r.cart.forEach((c) => {
          if (c.qty > 0 && !items.some((i) => i.id === c.item.id)) track(c.item.id, "cart");
          put(cartItem(c.item, c.choice), c.qty);
        });
        if (r.order) clear();
        setMsgs((m) => [...m, { role: "assistant", text: r.text, extra: r }]);
      } catch (e) {
        const known = e instanceof Error && e.name === "Error" && e.message;
        setMsgs((m) => [...m, { role: "assistant", failed: true, text: known || "Não consegui responder agora. Confira sua internet e tente de novo." }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, msgs, items, put, clear],
  );

  // Botões da loja ("Tirar dúvidas com a Ana") abrem o chat por evento.
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true);
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      if (text) sendRef.current(text);
    };
    window.addEventListener(ANA_EVENT, onOpen);
    return () => window.removeEventListener(ANA_EVENT, onOpen);
  }, []);

  // No celular a Ana fica no cabeçalho; o botão flutuante é só do computador.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 761px)");
    const update = () => setShowFab(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
    };
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => fab.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) return;
    const small = window.matchMedia("(max-width: 760px)").matches;
    if (small) document.body.style.overflow = "hidden";
    else input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  useEffect(() => {
    if (!open || !log.current) return;
    const last = log.current.querySelector<HTMLElement>(".ana-log > :last-child");
    // Mostra o começo da última mensagem quando ela é maior que a janela.
    const top = last ? Math.min(log.current.scrollHeight, last.offsetTop - 12) : log.current.scrollHeight;
    log.current.scrollTo({ top, behavior: "smooth" });
  }, [msgs, busy, open]);

  const leave = () => window.matchMedia("(max-width: 760px)").matches && setOpen(false);

  if (!open) {
    if (!showFab) return null;
    return (
      <button ref={fab} type="button" className={`ana-fab${path.startsWith("/produto/") ? " mini" : ""}`} onClick={() => setOpen(true)} aria-label="Falar com a Ana, assistente virtual">
        <AnaAvatar size={46} />
        <span>Fale com a Ana</span>
      </button>
    );
  }

  return (
    <section className="ana" role="dialog" aria-label="Conversa com a Ana, assistente virtual">
      <header className="ana-head">
        <AnaAvatar size={42} />
        <div>
          <strong>Ana</strong>
          <span>Inteligência artificial da AlphaStore</span>
        </div>
        <button type="button" className="icon-btn" aria-label="Começar nova conversa" onClick={() => setMsgs([HELLO])} disabled={busy}>
          <RotateCcw aria-hidden="true" />
        </button>
        <button type="button" className="icon-btn" aria-label="Fechar conversa" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </header>

      <div className="ana-scroll" ref={log}>
        <div className="ana-log" role="log" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`ana-msg ${m.role}${m.failed ? " failed" : ""}`}>
              <p>{m.text}</p>
              {m.extra && <Extra r={m.extra} onAdd={(c) => add(cartItem(c), 1, { silent: true })} onLeave={leave} />}
            </div>
          ))}
          {busy && (
            <div className="ana-msg assistant">
              <p className="ana-typing" aria-label="Ana está escrevendo">
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
        </div>
        {msgs.length === 1 && !busy && (
          <div className="ana-ideas">
            {IDEAS.map((t) => (
              <button key={t} type="button" className="pill" onClick={() => send(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {count > 0 && (
        <Link href="/carrinho" className="ana-cart" onClick={leave}>
          <ShoppingCart aria-hidden="true" />
          <span>
            {count} {count === 1 ? "item" : "itens"} no carrinho
          </span>
          <strong>Finalizar</strong>
        </Link>
      )}
      <form
        className="ana-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <textarea
          ref={input}
          rows={1}
          value={draft}
          maxLength={1000}
          placeholder="Escreva sua mensagem"
          aria-label="Mensagem para a Ana"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={busy || !draft.trim()} aria-label="Enviar">
          <Send aria-hidden="true" />
        </button>
      </form>
      <p className="ana-note">A Ana é uma IA e pode errar. Confira o pedido antes de enviar.</p>
    </section>
  );
}

function Extra({ r, onAdd, onLeave }: { r: AnaReply; onAdd: (c: AnaCard) => void; onLeave: () => void }) {
  const [added, setAdded] = useState<number[]>([]);
  return (
    <>
      {r.cards.length > 0 && (
        <ul className="ana-cards">
          {r.cards.map((c) => (
            <li key={c.id}>
              <Link href={`/produto/${c.slug}`} className="line-img" tabIndex={-1} aria-hidden="true" onClick={onLeave}>
                <ProductImage src={c.image} alt="" categorySlug={c.category} />
              </Link>
              <div>
                <Link href={`/produto/${c.slug}`} onClick={onLeave}>
                  {c.name}
                </Link>
                <strong className="num">{money(c.price)}</strong>
              </div>
              {c.offer ? (
                <a className="btn btn-outline btn-sm" href={c.offer.href} target="_blank" rel="sponsored noopener">
                  {c.offer.label}
                  <ExternalLink aria-hidden="true" />
                </a>
              ) : c.options && c.maxQty !== 0 ? (
                <Link href={`/produto/${c.slug}`} className="btn btn-soft btn-sm" onClick={onLeave}>
                  Escolher
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={c.maxQty === 0}
                  onClick={() => {
                    onAdd(c);
                    setAdded((a) => [...a, c.id]);
                  }}
                >
                  {c.maxQty === 0 ? "Esgotado" : added.includes(c.id) ? "Adicionar mais" : "Adicionar"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {r.checkout && (
        <Link href="/carrinho" className="btn btn-primary btn-block" onClick={onLeave}>
          Finalizar pedido
        </Link>
      )}
      {r.order?.pix && <PixBox pix={r.order.pix} />}
      {r.order && (
        <a href={r.order.waUrl} className="btn btn-primary btn-block" target="_blank" rel="noopener">
          <WhatsAppIcon /> Enviar pedido no WhatsApp
        </a>
      )}
      {r.order?.url && (
        <Link href={r.order.url} className="btn btn-outline btn-block" onClick={onLeave}>
          Acompanhar pedido
        </Link>
      )}
    </>
  );
}
