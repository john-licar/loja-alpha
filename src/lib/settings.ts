import { cache } from "react";
import { prisma } from "./db";

export const getSettings = cache(async () => {
  const s = await prisma.setting.findUnique({ where: { id: 1 } });
  return s ?? (await prisma.setting.create({ data: { id: 1 } }));
});

export type StoreSettings = Awaited<ReturnType<typeof getSettings>>;
