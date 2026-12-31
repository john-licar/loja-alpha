import { prisma } from "./db";
import { storeDay } from "./day";

export type StatField = "views" | "carts" | "clicks";

/** Soma 1 no contador do produto no dia. Guarda só totais: nada sobre quem visitou. */
export async function bump(productId: number, field: StatField) {
  const day = storeDay();
  await prisma.productStat.upsert({
    where: { productId_day: { productId, day } },
    create: { productId, day, [field]: 1 },
    update: { [field]: { increment: 1 } },
  });
}

export const isBot = (ua: string | null) => /bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(ua ?? "");
