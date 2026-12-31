"use client";

import Link from "@/components/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProductImage } from "./product-image";

export type Slide = {
  key: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  kind: "banner" | "ad" | "product";
  image?: string | null;
  categorySlug?: string | null;
  price?: string;
  oldPrice?: string;
};

const EVERY = 5500;

/** Carrossel de anúncios da página inicial. Passa sozinho, aceita arrastar no celular e pode ser pausado. */
export function AdsCarousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const many = slides.length > 1;

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const n = (i + slides.length) % slides.length;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  }, [slides.length]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (!many || paused || hold) return;
    const t = setTimeout(() => !document.hidden && go(index + 1), EVERY);
    return () => clearTimeout(t);
  }, [index, many, paused, hold, go]);

  return (
    <section
      className="ads"
      aria-roledescription="carrossel"
      aria-label="Anúncios"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
    >
      <div
        className="ads-track"
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {slides.map((s, i) => (
          <div className={`ads-slide${i === index ? " on" : ""}`} key={s.key} inert={i !== index} role="group" aria-label={`${i + 1} de ${slides.length}`}>
            <SlideView s={s} first={i === 0} />
          </div>
        ))}
      </div>
      {many && (
        <>
          <button type="button" className="ads-side prev" onClick={() => go(index - 1)} aria-label="Anúncio anterior">
            <ChevronLeft aria-hidden="true" />
          </button>
          <button type="button" className="ads-side next" onClick={() => go(index + 1)} aria-label="Próximo anúncio">
            <ChevronRight aria-hidden="true" />
          </button>
          <div className="ads-ctrl">
            <div className="ads-dots">
              {slides.map((s, i) => (
                <button key={s.key} type="button" aria-label={`Ir para o anúncio ${i + 1}`} aria-current={i === index} onClick={() => go(i)} />
              ))}
            </div>
            <button type="button" className="ads-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Continuar anúncios" : "Pausar anúncios"}>
              {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function SlideView({ s, first }: { s: Slide; first: boolean }) {
  const H = first ? "h1" : "h2";
  const full = s.kind !== "product" && !!s.image;
  const external = /^https?:/i.test(s.href);
  const button = (
    <>
      {s.cta}
      <ChevronRight aria-hidden="true" />
    </>
  );
  return (
    <div className={`banner ${s.kind}${full ? " with-image" : ""}`}>
      {full && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="banner-img" src={s.image!} alt="" />
      )}
      <div className="banner-copy">
        <H>{s.title}</H>
        {s.text && <p>{s.text}</p>}
        {s.price && (
          <div className="banner-price num">
            {s.oldPrice && <s>{s.oldPrice}</s>}
            <strong>{s.price}</strong>
          </div>
        )}
        {external ? (
          <a href={s.href} className="btn" target="_blank" rel="noopener">
            {button}
          </a>
        ) : (
          <Link href={s.href} className="btn">
            {button}
          </Link>
        )}
      </div>
      {!full && (
        <div className="banner-art" aria-hidden="true">
          {s.kind === "product" ? (
            <div className="banner-photo">
              <ProductImage src={s.image} alt="" categorySlug={s.categorySlug} />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/logo.jpg" alt="" />
          )}
        </div>
      )}
    </div>
  );
}
