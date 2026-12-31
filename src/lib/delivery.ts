// Cidades atendidas e a taxa de cada uma. Usado no carrinho (cliente) e no servidor.
export type City = { name: string; fee: number | null }; // centavos; 0 = grátis; null = a combinar

const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export function cityList(s: { cities: string; cityFees: string }): City[] {
  let fees: Record<string, unknown> = {};
  try {
    const v = JSON.parse(s.cityFees);
    if (v && typeof v === "object") fees = v;
  } catch {}
  return s.cities
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean)
    .map((name) => ({ name, fee: typeof fees[name] === "number" ? (fees[name] as number) : null }));
}

/** Acha a cidade mesmo sem acento ou com maiúsculas trocadas. */
export const findCity = (cities: City[], name: string) => cities.find((c) => key(c.name) === key(name));

/** Primeira cidade com entrega grátis, para os avisos da loja; "" se nenhuma. */
export const freeCity = (cities: City[]) => cities.find((c) => c.fee === 0)?.name ?? "";

export const PICKUP = "RETIRADA";
