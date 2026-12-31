"use client";

import { CircleAlert, ImagePlus, ShoppingCart, X } from "lucide-react";
import { useGo } from "./loading";
import { useRef, useState } from "react";
import { LETTERS, PREVIEWS, TEXT_MAX, joinLines, type Choice, type ColorOption, type LetterId, type PhotoResult } from "@/lib/options";
import { shrinkImage } from "@/lib/shrink-image";
import { useCart, type CartItem } from "./cart";
import { useProductChoice } from "./product-choice";
import { ArtEditor } from "./art-editor";
import { QtyStepper } from "./qty-stepper";

type Item = Omit<CartItem, "qty">;
export type BuyOptions = { colors: ColorOption[]; sizes: string[]; askSize: boolean; askText: string; askPhoto: boolean };
/** Produto com arte editável: o bloco de compra monta a página toda, com a arte de um lado e a compra do outro. */
export type ArtLayout = { kind: string; extra: string[]; info: React.ReactNode; after: React.ReactNode };

export function AddToCartButton({ item, label = "Adicionar", className = "btn btn-soft" }: { item: Item; label?: string; className?: string }) {
  const { add } = useCart();
  const out = item.maxQty === 0;
  return (
    <button type="button" className={className} disabled={out} onClick={() => add(item)}>
      <ShoppingCart aria-hidden="true" />
      {out ? "Esgotado" : label}
    </button>
  );
}

/** Bloco de compra da página do produto: cor, tamanho, foto, quantidade e botões. */
export function BuyBox({ item, options, art }: { item: Item; options: BuyOptions; art?: ArtLayout }) {
  const { colors, sizes, askSize, askText, askPhoto } = options;
  const { add } = useCart();
  const go = useGo();
  const { color: picked, setColor } = useProductChoice();
  // Na arte editável o cliente já vê uma cor, então ela já vale.
  const color = picked || (art ? (colors.find((c) => c.available)?.name ?? "") : "");
  const [size, setSize] = useState("");
  const [typed, setText] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const text = art ? joinLines(lines) : typed;
  const [letter, setLetter] = useState<LetterId>(art ? PREVIEWS[art.kind].font : "cursiva");
  const [photo, setPhoto] = useState("");
  const [sending, setSending] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [errors, setErrors] = useState<{ color?: string; size?: string; text?: string }>({});
  const [qty, setQty] = useState(1);
  const colorBox = useRef<HTMLFieldSetElement>(null);
  const sizeBox = useRef<HTMLDivElement>(null);
  const textBox = useRef<HTMLDivElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);

  const out = item.maxQty === 0 || (colors.length > 0 && colors.every((c) => !c.available));
  const max = item.maxQty ?? 99;
  const shown = colors.find((c) => c.name === color) ?? colors[0];

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError("");
    setSending(true);
    try {
      const fd = new FormData();
      fd.set("photo", await shrinkImage(file, 3000, 3 * 1024 * 1024));
      const res: PhotoResult = await (await fetch("/api/foto", { method: "POST", body: fd })).json();
      if (res.ok) setPhoto(res.url);
      else setPhotoError(res.error);
    } catch {
      setPhotoError("Não conseguimos enviar a foto. Confira sua internet e tente de novo.");
    } finally {
      setSending(false);
    }
  }

  /** Confere as escolhas e devolve o item pronto, ou leva o cliente ao que falta. */
  function chosen(): Item | null {
    const next: typeof errors = {};
    if (colors.length && !color) next.color = "Escolha uma cor.";
    if (sizes.length && !size) next.size = "Escolha um tamanho.";
    else if (askSize && !size.trim()) next.size = "Informe a medida, ex.: 50 x 30 cm.";
    if (art && !lines[0]?.trim()) next.text = `Falta preencher: ${PREVIEWS[art.kind].fields[0].label.toLowerCase()}.`;
    else if (askText && !text.trim()) next.text = "Escreva o texto que vai no produto.";
    setErrors(next);
    if (art && next.text && !next.size) {
      firstInput.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      firstInput.current?.focus({ preventScroll: true });
      return null;
    }
    if (next.color || next.size || next.text) {
      const box = next.color ? colorBox.current : next.size ? sizeBox.current : textBox.current;
      box?.scrollIntoView({ block: "center", behavior: "smooth" });
      box?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true });
      return null;
    }
    const choice: Choice = {
      ...(color ? { color } : {}),
      ...(size.trim() ? { size: size.trim() } : {}),
      ...(askText ? { text: text.replace(/\s+/g, " ").trim() } : {}),
      ...(art ? { font: LETTERS[letter] } : {}),
      ...(photo ? { photo } : {}),
    };
    return { ...item, ...choice, image: colors.find((c) => c.name === color)?.image || item.image };
  }

  const box = (
    <div className="buy-ctas">
      {!out && !art && colors.length > 0 && (
        <fieldset className="opt" ref={colorBox} aria-describedby={errors.color ? "err-cor" : undefined}>
          <legend>
            Cor: <strong>{color || "escolha uma"}</strong>
          </legend>
          <div className="swatches">
            {colors.map((c) => (
              <label key={c.name} className={`swatch${c.available ? "" : " off"}`}>
                <input
                  type="radio"
                  name="cor"
                  value={c.name}
                  checked={color === c.name}
                  disabled={!c.available}
                  onChange={() => {
                    setColor(c.name);
                    setErrors((e) => ({ ...e, color: undefined }));
                  }}
                />
                <span>
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" />
                  ) : (
                    <i style={{ background: c.hex }} />
                  )}
                  <b>{c.name}</b>
                  {!c.available && <small>Esgotada</small>}
                </span>
              </label>
            ))}
          </div>
          {errors.color && <OptError id="err-cor">{errors.color}</OptError>}
        </fieldset>
      )}

      {!out && sizes.length > 0 && (
        <div className="opt" ref={sizeBox}>
          <fieldset aria-describedby={errors.size ? "err-tam" : undefined}>
            <legend>
              Tamanho: <strong>{size || "escolha um"}</strong>
            </legend>
            <div className="radios">
              {sizes.map((s) => (
                <label className="radio" key={s}>
                  <input
                    type="radio"
                    name="tamanho"
                    value={s}
                    checked={size === s}
                    onChange={() => {
                      setSize(s);
                      setErrors((e) => ({ ...e, size: undefined }));
                    }}
                  />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {errors.size && <OptError id="err-tam">{errors.size}</OptError>}
        </div>
      )}

      {!out && !sizes.length && askSize && (
        <div className="opt" ref={sizeBox}>
          <label className="field">
            <span>Medida que você precisa</span>
            <input
              value={size}
              maxLength={60}
              placeholder="Ex.: 50 x 30 cm"
              aria-invalid={!!errors.size}
              aria-describedby={errors.size ? "err-tam" : undefined}
              onChange={(e) => {
                setSize(e.target.value);
                setErrors((x) => ({ ...x, size: undefined }));
              }}
            />
          </label>
          {errors.size && <OptError id="err-tam">{errors.size}</OptError>}
        </div>
      )}

      {!out && !art && askText && (
        <div className="opt" ref={textBox}>
          <label className="field">
            <span>{askText}</span>
            <input
              value={typed}
              maxLength={TEXT_MAX}
              autoComplete="off"
              aria-invalid={!!errors.text}
              aria-describedby={errors.text ? "err-texto" : undefined}
              onChange={(e) => {
                setText(e.target.value);
                setErrors((x) => ({ ...x, text: undefined }));
              }}
            />
            <small>Escreva como quer ver no produto, com acentos e maiúsculas.</small>
          </label>
          {errors.text && <OptError id="err-texto">{errors.text}</OptError>}
        </div>
      )}

      {!out && askPhoto && (
        <div className="opt">
          {photo ? (
            <div className="photo-ok">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="Sua foto" />
              <div>
                <strong>Foto recebida</strong>
                <span>Vamos usar esta foto no seu produto.</span>
              </div>
              <button type="button" className="icon-btn" aria-label="Remover foto" onClick={() => setPhoto("")}>
                <X aria-hidden="true" />
              </button>
            </div>
          ) : (
            <label className={`photo-pick${sending ? " busy" : ""}`}>
              <ImagePlus aria-hidden="true" />
              <span>
                <strong>{sending ? "Enviando foto..." : art ? "Enviar minha logo" : "Enviar minha foto"}</strong>
                <small>JPG, PNG ou WEBP. Se preferir, mande depois pelo WhatsApp.</small>
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={sending}
                onChange={(e) => {
                  onPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {photoError && <OptError>{photoError}</OptError>}
        </div>
      )}

      {!out && (
        <div className="qty-row">
          <span>Quantidade</span>
          <QtyStepper value={qty} min={1} max={max} onChange={setQty} />
          {item.maxQty !== null && <span>({item.maxQty} disponíveis)</span>}
        </div>
      )}
      <div className="buy-bar">
      <button
        type="button"
        className="btn btn-primary btn-lg"
        disabled={out || sending}
        onClick={() => {
          const it = chosen();
          if (!it) return;
          add(it, qty, { silent: true });
          go("/carrinho");
        }}
      >
        {out ? "Esgotado" : "Comprar agora"}
      </button>
      </div>
      {!out && (
        <button
          type="button"
          className="btn btn-soft btn-lg"
          disabled={sending}
          onClick={() => {
            const it = chosen();
            if (it) add(it, qty);
          }}
        >
          <ShoppingCart aria-hidden="true" />
          Adicionar ao carrinho
        </button>
      )}
    </div>
  );
  if (!art) return box;

  return (
    <>
      <div className="buy art-info">{art.info}</div>
      <ArtEditor
        kind={art.kind}
        image={shown?.image || item.image}
        alt={item.name}
        extra={art.extra}
        colors={colors}
        color={shown ?? { name: "Preta", hex: "#1b1a19" }}
        onColor={setColor}
        letter={letter}
        onLetter={setLetter}
        lines={lines}
        onLine={(i, v) => {
          setLines((l) => PREVIEWS[art.kind].fields.map((_, n) => (n === i ? v : (l[n] ?? ""))));
          setErrors((x) => ({ ...x, text: undefined }));
        }}
        error={errors.text}
        errorId="err-arte"
        firstInput={firstInput}
      />
      <div className="buy art-buy">
        {box}
        {art.after}
      </div>
    </>
  );
}

function OptError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p className="opt-err" id={id} role="alert">
      <CircleAlert aria-hidden="true" /> {children}
    </p>
  );
}
