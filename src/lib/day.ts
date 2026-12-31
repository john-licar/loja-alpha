/* Datas no horário da loja (Maranhão, UTC-3), mesmo que o servidor fique em outro fuso. */
const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit" });

/** "2026-12-27" */
export const storeDay = (d = new Date()) => fmt.format(d);

/** Primeiro instante do dia informado. */
export const dayStart = (day: string) => new Date(`${day}T00:00:00-03:00`);

/** Dia de `n` dias atrás. */
export const daysAgo = (n: number) => storeDay(new Date(Date.now() - n * 86_400_000));

/** "2026-12-27" → "27/12/2026" */
export const prettyDay = (day: string) => day.split("-").reverse().join("/");
