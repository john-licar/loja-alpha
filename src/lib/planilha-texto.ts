/** Leitura do CSV da planilha e arrumação dos textos, que lá vêm em maiúsculas e sem acento. */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toUpperCase();

const FIX: Record<string, string> = {
  ESPATULA: "espátula", LAMINA: "lâmina", LAMPADA: "lâmpada", CRACHA: "crachá", ACRILICA: "acrílica", ACRILICO: "acrílico", ACO: "aço",
  METALICA: "metálica", METALICO: "metálico", INSTANTANIO: "instantânea", INSTANTANEA: "instantânea", PROFESSIONAL: "profissional", SELENTA: "selante",
  CRESCEND: "Crescent", FLOUR: "fluor", RENOK: "Ronek", BUFFERO: "Buffer", LILAS: "lilás", CAPO: "capô", RIGIDA: "rígida", RIGIDO: "rígido", FLEXIVEL: "flexível",
  APLICACAO: "aplicação", RETANGULO: "retângulo", PLASTICO: "plástico", PLASTICA: "plástica", TROFEU: "troféu", CORDAO: "cordão", ELETRICA: "elétrica", ELETRICO: "elétrico", AUTOMATICO: "automático",
};
const UPPER = new Set(["LED", "EVA", "PVC", "ACM", "MDF", "UV", "USB", "RGB", "DTF", "PRO", "BK", "RG", "AM", "SK2"]);
const PROPER = new Set("RONEK JOKER EXFAK ULTRABOND LUFKIN NYCON TRAMONTINA IMPRIMAX FERTAK FERTAX CORTAG EMPALUX PAINT COLOR".split(" "));
const UNITS: Record<string, string> = { MM: "mm", CM: "cm", M: "m", MT: "m", MTS: "m", ML: "ml", G: "g", KG: "kg", L: "L", W: "W", V: "V", A: "A" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "FITA LED DE 5MT AZUL" → "Fita LED de 5 m azul" */
export function tidyName(raw: string, brand = ""): string {
  const brands = new Set(plain(brand).split(" "));
  const words = raw
    .replace(/\s+-\s*|-\s+/g, " ")
    .replace(/(\p{L}{2,})-(\d{4})\b/gu, "$1 $2")
    .trim()
    .split(/\s+/);
  const out = words.map((w, i) => {
    const p = plain(w);
    const unit = /^(\d{1,3}(?:[.,]\d+)?)([A-Z]+)$/.exec(p);
    if (unit && UNITS[unit[2]]) return `${unit[1]} ${UNITS[unit[2]]}`;
    if (UNITS[p] && /\d$/.test(words[i - 1] ?? "")) return UNITS[p];
    if (/^\d+X\d+([.,]\d+)?$/.test(p)) return p.toLowerCase();
    if (/\d/.test(p) || UPPER.has(p) || p === "L") return w.toUpperCase();
    if (FIX[p]) return FIX[p];
    if (PROPER.has(p) || (p.length > 2 && brands.has(p))) return cap(w.toLowerCase());
    return w.toLowerCase();
  });
  return cap(out.join(" ")).slice(0, 120);
}

export const tidyBrand = (b: string) => {
  if (plain(b) === "PAINTCOLOR") return "Paint Color";
  return b.trim().toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a: string, c: string) => a + c.toUpperCase());
};

const CATS: Record<string, string> = {
  EPI: "Ferramentas", FITA: "Fitas e tintas", FITAS: "Fitas e tintas", "TINTA SPRAY": "Fitas e tintas", TINTAS: "Fitas e tintas", "VEDA CALHA": "Fitas e tintas",
  COLA: "Fitas e tintas", COLAS: "Fitas e tintas", LED: "LED", CARIMBO: "Carimbos", CRACHA: "Crachás",
};
/** Nome da categoria na loja para a categoria escrita na planilha. */
export const storeCategory = (c: string) => (c.trim() ? (CATS[plain(c)] ?? tidyName(c)) : "");
