"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Car, Croissant, Dumbbell, GraduationCap, HardHat, HeartPulse, Pause, PawPrint, Play, Scissors, Store, Utensils, type LucideIcon } from "lucide-react";
import { STRIP_SPEEDS, type Company, type StripSpeed, type StripStyle } from "@/lib/empresas";

const ICONS: Record<string, LucideIcon> = { LOJA: Store, PADARIA: Croissant, RESTAURANTE: Utensils, SAUDE: HeartPulse, ESCOLA: GraduationCap, ACADEMIA: Dumbbell, PET: PawPrint, BELEZA: Scissors, OBRA: HardHat, CARRO: Car };

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Faixa animada das empresas atendidas. Passa sozinha, acompanha o dedo, continua com o impulso ao soltar,
 * e acelera com a rolagem da página. As posições são escritas direto no elemento, sem render.
 */
export function CompanyStrip({ title, text, style, speed, items }: { title: string; text?: string; style: StripStyle; speed: StripSpeed; items: Company[] }) {
  const rows = style === "DUAS" && items.length > 1 ? [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)] : [items];
  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(4);
  const [paused, setPaused] = useState(false);
  const live = useRef({ x: 0, v: 0, paused: false, hover: false, focus: false, drag: null as null | { id: number; from: number; last: number; sign: number; at: number; v: number; moved: boolean }, dragged: false, wake: () => {} });
  const ids = items.map((c) => c.id).join();

  useEffect(() => {
    if (reduced()) setPaused(true);
  }, []);
  useEffect(() => {
    live.current.paused = paused;
    live.current.wake();
  }, [paused]);

  useEffect(() => {
    const el = view.current!, s = live.current;
    const tracks = [...el.querySelectorAll<HTMLElement>(".co-track")];
    let loops: number[] = [], width = 0, tiles: { el: HTMLElement; mid: number }[] = [];

    const draw = () => {
      // x anda em "voltas" da primeira fileira; a segunda faz o mesmo caminho ao contrário.
      const loop = loops[0];
      if (!loop) return;
      if (s.x >= loop) s.x -= loop;
      else if (s.x < -loop) s.x += loop;
      const part = s.x / loop;
      tracks.forEach((t, i) => {
        const x = (i ? -part : part) * loops[i];
        t.style.transform = `translate3d(${-(loops[i] + x)}px,0,0)`;
      });
      if (style === "DESTAQUE") {
        for (const t of tiles) {
          const d = Math.min(1, Math.abs(t.mid - loop - s.x - width / 2) / Math.min(width / 2, 420));
          const k = 1 - d * d * (3 - 2 * d);
          t.el.style.transform = `scale(${0.82 + 0.22 * k})`;
          t.el.style.opacity = String(0.55 + 0.45 * k);
        }
      }
    };

    const measure = () => {
      width = el.clientWidth;
      if (!width) return;
      const before = loops[0];
      loops = tracks.map((t) => (t.children[1] as HTMLElement).offsetLeft - (t.children[0] as HTMLElement).offsetLeft);
      tiles = style === "DESTAQUE" ? [...el.querySelectorAll<HTMLElement>(".co-tile")].map((t) => ({ el: t, mid: t.offsetLeft + t.offsetWidth / 2 })) : [];
      if (before) s.x = (s.x / before) * loops[0];
      setCopies(Math.min(24, Math.ceil(width / Math.min(...loops)) + 3));
      draw();
    };

    let raf = 0, last = 0, seen = false;
    const target = () => (s.paused || s.hover || s.focus || s.drag ? 0 : STRIP_SPEEDS[speed]);
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (!s.drag?.moved) {
        const goal = target();
        s.v += (goal - s.v) * (1 - Math.exp(-dt / 0.42));
        if (!goal && Math.abs(s.v) < 1) s.v = 0;
        s.x += s.v * dt;
      }
      draw();
      // Parada de vez: desliga o relógio até alguém mexer.
      raf = seen && (s.v || target() || s.drag) ? requestAnimationFrame(frame) : 0;
    };
    s.wake = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const size = new ResizeObserver(measure);
    size.observe(el);
    for (const t of tracks) size.observe(t.firstElementChild!); // o logo que carrega muda a largura
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      s.wake();
    });
    io.observe(el);

    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (!seen || s.paused || s.hover || s.focus || s.drag || reduced()) return;
      s.v = Math.max(-700, Math.min(700, s.v + dy * 1.6));
      s.wake();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      s.wake = () => {};
    };
  }, [style, speed, ids, copies]);

  function down(e: React.PointerEvent<HTMLDivElement>) {
    const s = live.current;
    s.dragged = false;
    if (e.button !== 0 || s.drag) return;
    const row = (e.target as HTMLElement).closest(".co-track");
    s.v = 0; // segura a faixa onde ela está
    s.drag = { id: e.pointerId, from: e.clientX, last: e.clientX, sign: row && row !== view.current!.querySelector(".co-track") ? -1 : 1, at: e.timeStamp, v: 0, moved: false };
  }
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const s = live.current, d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.from) < 6) return;
      d.moved = s.dragged = true;
      d.last = e.clientX;
      d.at = e.timeStamp;
      view.current!.setPointerCapture(e.pointerId);
      view.current!.dataset.drag = "";
      s.wake();
      return;
    }
    const dx = (d.last - e.clientX) * d.sign;
    if (!dx) return;
    s.x += dx;
    d.v = (dx / Math.max(8, e.timeStamp - d.at)) * 1000;
    d.last = e.clientX;
    d.at = e.timeStamp;
    s.wake();
  }
  function up(e: React.PointerEvent<HTMLDivElement>) {
    const s = live.current, d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    delete view.current!.dataset.drag;
    const still = e.type === "pointercancel" || !d.moved || e.timeStamp - d.at > 50 || reduced();
    s.v = still ? 0 : Math.max(-2600, Math.min(2600, d.v));
    s.wake();
  }

  function goTo(tile: HTMLElement) {
    // Teclado: traz a empresa em foco para o meio da faixa.
    const s = live.current, row = tile.closest<HTMLElement>(".co-track")!;
    view.current!.scrollLeft = 0;
    const box = tile.getBoundingClientRect(), v = view.current!.getBoundingClientRect();
    if (box.left >= v.left + 24 && box.right <= v.right - 24) return;
    const first = row === view.current!.querySelector(".co-track");
    const set = (r: HTMLElement) => (r.children[1] as HTMLElement).offsetLeft - (r.children[0] as HTMLElement).offsetLeft;
    const gap = box.left + box.width / 2 - v.left - v.width / 2;
    s.v = 0;
    s.x += first ? gap : (-gap / set(row)) * set(view.current!.querySelector<HTMLElement>(".co-track")!);
    s.wake();
  }

  if (!items.length) return null;
  return (
    <section
      ref={root}
      className={`co co-${style.toLowerCase()}`}
      aria-label={title}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") live.current.hover = true; }}
      onPointerLeave={() => { live.current.hover = false; live.current.wake(); }}
      onFocus={(e) => { if (e.target.matches(":focus-visible")) live.current.focus = true; }}
      onBlur={() => { live.current.focus = false; live.current.wake(); }}
    >
      <div className="co-head">
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      <div
        className="co-view"
        ref={view}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => { if (live.current.dragged) { e.preventDefault(); e.stopPropagation(); live.current.dragged = false; } }}
      >
        {rows.map((row, r) => (
          <div className="co-track" key={r}>
            {Array.from({ length: copies }, (_, n) => (
              // A segunda volta é a "de verdade"; as outras são cópias para a faixa não ter fim.
              <ul className="co-set" key={n} aria-hidden={n !== 1 || undefined}>
                {row.map((c) => <Tile key={c.id} c={c} copy={n !== 1} onFocus={goTo} />)}
              </ul>
            ))}
          </div>
        ))}
      </div>
      {/* Só aparece para quem navega pelo teclado; com o mouse ou o dedo, basta parar em cima ou segurar. */}
      <button type="button" className="co-pause" onClick={() => setPaused((p) => !p)}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />} {paused ? "Continuar a animação" : "Pausar a animação"}
      </button>
    </section>
  );
}

function Tile({ c, copy, onFocus }: { c: Company; copy: boolean; onFocus: (el: HTMLElement) => void }) {
  const Icon = ICONS[c.trade] ?? Building2;
  const body = c.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={c.logo} alt={c.name} draggable={false} />
  ) : (
    <>
      <Icon aria-hidden="true" />
      <span>{c.name}</span>
    </>
  );
  const out = /^https?:/i.test(c.link);
  return (
    <li>
      {c.link ? (
        <a className="co-tile" href={c.link} title={c.name} {...(out ? { target: "_blank", rel: "noopener" } : {})} tabIndex={copy ? -1 : undefined} draggable={false} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onFocus(e.currentTarget); }}>{body}</a>
      ) : (
        <div className="co-tile" title={c.logo ? c.name : undefined}>{body}</div>
      )}
    </li>
  );
}
