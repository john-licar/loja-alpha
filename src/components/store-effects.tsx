"use client";

import { useEffect } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Abertura da loja: aparece uma vez por visita. O CSS faz a animação e some sozinho. */
export function Intro() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(!sessionStorage.getItem("alphastore.intro")){sessionStorage.setItem("alphastore.intro","1");document.documentElement.dataset.intro="1"}}catch(e){}`,
        }}
      />
      <div className="intro" aria-hidden="true">
        <div className="intro-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" width={96} height={96} />
          <span className="intro-bar" />
        </div>
      </div>
    </>
  );
}

/** Efeito ímã, discreto: os cards cedem poucos pixels na direção do mouse quando ele chega perto. */
function useMagnet() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || calm()) return;
    const REACH = 56; // distância (px) em que o ímã começa a puxar
    const PULL = 3; // deslocamento máximo (px)
    const moved = new Map<HTMLElement, { x: number; y: number }>();
    let raf = 0;
    let mx = -9999;
    let my = -9999;

    const frame = () => {
      raf = 0;
      let moving = false;
      document.querySelectorAll<HTMLElement>(".card").forEach((el) => {
        const cur = moved.get(el) ?? { x: 0, y: 0 };
        const r = el.getBoundingClientRect();
        const left = r.left - cur.x;
        const top = r.top - cur.y;
        const gx = Math.max(left - mx, 0, mx - (left + r.width));
        const gy = Math.max(top - my, 0, my - (top + r.height));
        const force = Math.max(0, 1 - Math.hypot(gx, gy) / REACH);
        let tx = 0;
        let ty = 0;
        if (force > 0) {
          tx = Math.max(-1, Math.min(1, (mx - (left + r.width / 2)) / (r.width / 2))) * PULL * force;
          ty = Math.max(-1, Math.min(1, (my - (top + r.height / 2)) / (r.height / 2))) * PULL * force;
        } else if (!moved.has(el)) return;

        const x = cur.x + (tx - cur.x) * 0.2;
        const y = cur.y + (ty - cur.y) * 0.2;
        if (force === 0 && Math.hypot(x, y) < 0.1) {
          moved.delete(el);
          el.style.removeProperty("transform");
          return;
        }
        moved.set(el, { x, y });
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        if (Math.hypot(tx - x, ty - y) > 0.1) moving = true;
      });
      for (const el of moved.keys()) if (!el.isConnected) moved.delete(el);
      if (moving) tick();
    };
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
      tick();
    };
    const onLeave = () => {
      mx = my = -9999;
      tick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", tick, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", tick);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);
}

export function StoreEffects() {
  useMagnet();
  return null;
}
