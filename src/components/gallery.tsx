"use client";

import { useEffect, useMemo, useState } from "react";
import type { ColorOption } from "@/lib/options";
import { useProductChoice } from "./product-choice";
import { ProductImage } from "./product-image";

export function Gallery({ images, colors = [], alt, categorySlug }: { images: string[]; colors?: ColorOption[]; alt: string; categorySlug?: string | null }) {
  const { color } = useProductChoice();
  const [i, setI] = useState(0);
  // Fotos do produto e, em seguida, as das cores (sem repetir).
  const all = useMemo(() => [...new Set([...images, ...colors.map((c) => c.image).filter(Boolean)])], [images, colors]);
  const colorOf = (src: string) => colors.find((c) => c.image === src)?.name;

  useEffect(() => {
    const src = colors.find((c) => c.name === color)?.image;
    if (src) setI(Math.max(0, all.indexOf(src)));
  }, [color, colors, all]);

  const single = all.length <= 1;
  const shown = colorOf(all[i] ?? "");
  return (
    <div className={`gallery${single ? " single" : ""}`}>
      {!single && (
        <div className="thumbs">
          {all.map((src, idx) => (
            <button
              key={src}
              type="button"
              aria-label={colorOf(src) ? `Foto na cor ${colorOf(src)}` : `Foto ${idx + 1}`}
              aria-current={idx === i}
              onClick={() => setI(idx)}
              onMouseEnter={() => setI(idx)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="gallery-main">
        <ProductImage key={all[i]} src={all[i]} alt={shown ? `${alt}, cor ${shown}` : alt} categorySlug={categorySlug} priority />
      </div>
    </div>
  );
}
