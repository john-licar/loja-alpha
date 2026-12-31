"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, Pencil, Plus } from "lucide-react";
import { LETTERS, LETTER_IDS, PREVIEWS, type ColorOption, type LetterId } from "@/lib/options";
import type { Preview3D, Spot } from "@/lib/previa-3d";

/** A arte do produto é o próprio editor: o cliente toca no texto, muda logo abaixo e escolhe a cor ali mesmo. */
export function ArtEditor({ kind, image, alt, extra, colors, color, onColor, letter, onLetter, lines, onLine, error, errorId, firstInput }: {
  kind: string;
  image: string | null;
  alt: string;
  /** Outras fotos do produto, sem as das cores. */
  extra: string[];
  colors: ColorOption[];
  color: { name: string; hex: string };
  onColor: (name: string) => void;
  letter: LetterId;
  onLetter: (id: LetterId) => void;
  lines: string[];
  onLine: (i: number, v: string) => void;
  error?: string;
  errorId: string;
  firstInput: React.RefObject<HTMLInputElement | null>;
}) {
  const { fields, fits } = PREVIEWS[kind];
  const wanted = useRef(letter);
  wanted.current = letter;
  const holder = useRef<HTMLDivElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [scene, setScene] = useState<Preview3D | null>(null);
  const [failed, setFailed] = useState(false);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [missing, setMissing] = useState(false);
  const [ready, setReady] = useState<LetterId | null>(null); // letra já baixada e em uso na arte
  const [letterError, setLetterError] = useState(false);
  const [editing, setEditing] = useState(-1);
  const [photo, setPhoto] = useState("");
  const texts = JSON.stringify(fields.map((_, i) => (lines[i] ?? "").replace(/\s+/g, " ").trim()));

  useEffect(() => {
    if (!holder.current) return;
    let gone = false;
    let made: Preview3D | null = null;
    // Um canvas novo por montagem: depois de liberado, o mesmo canvas não volta a desenhar.
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    holder.current.append(canvas);
    const start = () =>
      import("@/lib/previa-3d")
        .then((m) => (gone ? null : m.createPreview(canvas, kind, wanted.current, () => !gone && setFailed(true))))
        .then((p) => {
          if (!p) return;
          if (gone) return p.dispose();
          made = p;
          setScene(p);
        })
        .catch(() => !gone && setFailed(true));
    // Deixa a página aparecer primeiro.
    const t = setTimeout(start, 250);
    return () => {
      gone = true;
      clearTimeout(t);
      made?.dispose();
      canvas.remove();
      setScene(null);
      setSpots([]);
    };
  }, [kind]);

  // Baixa só a letra escolhida; enquanto isso a arte continua com a anterior.
  useEffect(() => {
    if (!scene) return;
    let old = false;
    setLetterError(false);
    scene.load(letter).then(
      () => !old && setReady(letter),
      () => !old && setLetterError(true),
    );
    return () => {
      old = true;
    };
  }, [scene, letter]);

  useEffect(() => {
    if (!scene || !ready) return;
    const t = setTimeout(() => {
      try {
        const now: string[] = JSON.parse(texts);
        const touched = now.some(Boolean);
        // Antes de escrever, a arte mostra o exemplo. Depois, linha opcional vazia vira um lugar para tocar.
        const r = scene.draw(
          fields.map((f, i) => ({ text: now[i] || (touched && f.optional ? "" : f.sample), ghost: f.sample })),
          { name: color.name, hex: color.hex },
          ready,
        );
        setSpots(r.spots);
        setMissing(r.missing);
      } catch {
        setFailed(true);
      }
    }, 60);
    return () => clearTimeout(t);
  }, [scene, ready, texts, fields, color.name, color.hex]);

  const live = spots.length > 0 && !failed;
  const touched = lines.some((l) => l.trim());
  const note = failed
    ? "Seu aparelho não conseguiu mostrar a arte ao vivo. O pedido funciona normalmente."
    : letterError
      ? "Não consegui mostrar esta letra agora. Ela continua valendo no pedido."
    : missing
      ? "Algum símbolo que você digitou não aparece na arte."
      : touched
        ? "Imagem aproximada do seu produto."
        : "Toque no texto da arte para colocar o seu.";

  return (
    <section className="studio" aria-label="Personalize o seu produto">
      <div className={`stage${live && !photo ? " on" : ""}`}>
        <div className="stage-art" ref={holder}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {(photo || image) && <img src={photo || image!} alt={alt} />}
        </div>
        {live && !photo && spots.map((s, i) => (
          <button
            key={i}
            type="button"
            className={`spot${editing === i ? " now" : ""}${s.empty ? " empty" : ""}`}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}
            aria-label={`Mudar ${fields[i].label.toLowerCase()} na arte`}
            onClick={() => {
              inputs.current[i]?.focus();
              inputs.current[i]?.select();
            }}
          >
            {s.empty ? <b><Plus aria-hidden="true" /> {fields[i].label}</b> : <Pencil aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p className="stage-note" aria-live="polite">{note}</p>

      {extra.length > 0 && (
        <div className="stage-photos">
          <button type="button" className="pill" aria-pressed={!photo} onClick={() => setPhoto("")}>Sua arte</button>
          {extra.map((src, i) => (
            <button key={src} type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={photo === src} onClick={() => setPhoto(src)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}

      <div className="studio-fields">
        {fields.map((f, i) => (
          <label className="field" key={f.label}>
            <span>{f.label} {f.optional && <em>(opcional)</em>}</span>
            <input
              ref={(el) => {
                inputs.current[i] = el;
                if (i === 0) firstInput.current = el;
              }}
              value={lines[i] ?? ""}
              maxLength={f.max}
              placeholder={f.sample}
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={i === 0 && !!error}
              aria-describedby={i === 0 && error ? errorId : undefined}
              onFocus={() => { setEditing(i); setPhoto(""); }}
              onBlur={() => setEditing(-1)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              onChange={(e) => onLine(i, e.target.value)}
            />
          </label>
        ))}
      </div>
      {error && <p className="opt-err" id={errorId} role="alert"><CircleAlert aria-hidden="true" /> {error}</p>}

      <fieldset className="opt letters">
        <legend>Letra: <strong>{LETTERS[letter]}</strong></legend>
        <div>
          {LETTER_IDS.map((id) => (
            <label key={id}>
              <input type="radio" name="letra" value={id} checked={letter === id} onChange={(e) => { onLetter(id); setPhoto(""); e.currentTarget.focus({ preventScroll: true }); }} aria-label={`${LETTERS[id]}. Combina com: ${fits[id]}`} />
              <span>
                <b className={`letra-${id}`} aria-hidden="true">{lines[0]?.trim() || fields[0].sample}</b>
                <small><strong>{LETTERS[id]}</strong> {fits[id]}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {colors.length > 0 && (
        <fieldset className="opt tones">
          <legend>Cor: <strong>{color.name}</strong></legend>
          <div>
            {colors.map((c) => (
              <label key={c.name} className={c.available ? "" : "off"}>
                <input type="radio" name="cor" value={c.name} checked={color.name === c.name} disabled={!c.available} onChange={(e) => { onColor(c.name); setPhoto(""); e.currentTarget.focus({ preventScroll: true }); }} />
                <span><i style={{ background: c.hex }} /> {c.name}{!c.available && <small>esgotada</small>}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </section>
  );
}
