import { coverImage } from "./options";

/** Cookie (só desta visita) com os produtos mostrados na última página inicial. */
export const SEEN_COOKIE = "alpha_vistos";

export const parseSeen = (v: string | undefined) => new Set((v ?? "").split(".").slice(0, 80).map(Number).filter((n) => Number.isInteger(n) && n > 0));

type P = { id: number; images: string; colors: string; stock: number | null };

/**
 * Embaralha os produtos para a vitrine não ser sempre a mesma: primeiro os que não apareceram da última vez,
 * depois os que apareceram, e os esgotados por último. Com foto, a chance de vir antes é o dobro.
 */
export function shuffleFresh<T extends P>(list: T[], seen: Set<number> = new Set()): T[] {
  const group = (p: T) => (p.stock === 0 ? 2 : 0) + (seen.has(p.id) ? 1 : 0);
  return list
    .map((p) => ({ p, g: group(p), k: -Math.log(1 - Math.random()) / (coverImage(p) ? 2 : 1) }))
    .sort((a, b) => a.g - b.g || a.k - b.k)
    .map((x) => x.p);
}
