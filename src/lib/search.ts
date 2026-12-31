// Busca de produtos da loja e da Ana: ignora acentos, plural e entende palavras parecidas.

export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Plural simples: cartoes → cartao, chaveiros → chaveiro. */
const stem = (w: string) => w.replace(/(oes|aos|aes)$/, "ao").replace(/s$/, "");
const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

/** Palavras que o cliente usa para a mesma coisa. Para ensinar outra, é só acrescentar aqui. */
const SAME = [
  ["caneca", "xicara", "copo"],
  ["squeeze", "garrafa", "garrafinha"],
  ["brinde", "lembranca", "lembrancinha"],
  ["adesivo", "etiqueta", "sticker"],
  ["luminaria", "abajur", "lampada"],
  ["fone", "headphone", "headset"],
  ["cartao", "cartaozinho"],
];
const variants = (t: string) => SAME.find((g) => g.includes(t)) ?? [t];

const STOP = new Set(
  "que com para por uma uns umas dos das tem voces voce fazem fazer quero queria gostaria preciso sobre tenho duvida produto produtos personalizado personalizados personalizada personalizadas ola bom boa dia tarde noite qual quais quanto custa preco ver mostrar comprar esse essa isso meu minha favor vende vendem ana oi loja mais".split(" "),
);

type Searchable = { name: string; description: string; category: { name: string } | null };

/** Uma letra trocada, a mais ou a menos ("chavero" → "chaveiro"). */
function almost(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (s: string, n: number) => s.slice(i + n);
  return rest(a, 1) === rest(b, 1) || rest(a, 0) === rest(b, 1) || rest(a, 1) === rest(b, 0);
}

export function searchTerms(query: string): string[] {
  const all = words(query);
  return all.filter((t) => t.length > 2 && !STOP.has(t)).map(stem);
}

/**
 * `exact`: produtos com todas as palavras. `similar`: quando não há nenhum exato,
 * os que têm alguma das palavras ou uma palavra quase igual.
 */
export function searchProducts<T extends Searchable>(all: T[], query: string): { exact: T[]; similar: T[] } {
  let terms = searchTerms(query);
  if (!terms.length) terms = words(query).map(stem).filter(Boolean); // só palavras comuns, ex.: "personalizados"
  if (!terms.length) return { exact: [], similar: [] };

  const scored = all.map((p) => {
    const name = words(p.name).map(stem);
    const rest = words(`${p.description.replace(/Produto de exemplo\..*/, "")} ${p.category?.name ?? ""}`).map(stem);
    const starts = (list: string[], t: string) => variants(t).some((v) => list.some((w) => w.startsWith(v)));
    const points = terms.map((t) => (starts(name, t) ? 3 : starts(rest, t) ? 1 : 0));
    const typo = terms.some((t) => t.length >= 5 && name.some((w) => almost(t, w)));
    return { p, hits: points.filter(Boolean).length, score: points.reduce((a: number, b) => a + b, 0), typo };
  });
  // Array.sort é estável: em empate vale a ordem que veio do banco.
  const rank = (list: typeof scored) => list.sort((a, b) => b.score - a.score).map((x) => x.p);
  const exact = rank(scored.filter((x) => x.hits === terms.length));
  return { exact, similar: exact.length ? [] : rank(scored.filter((x) => x.hits > 0 || x.typo)) };
}
