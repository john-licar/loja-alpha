import { parseImages } from "./format";

/** Uma cor do produto, com a foto dela. Cadastrada em painel > Produtos. */
export type ColorOption = { name: string; hex: string; image: string; available: boolean };

/** O que o cliente escolheu para um item do carrinho. */
export type Choice = { color?: string; size?: string; text?: string; /** nome da letra (LETTERS) */ font?: string; photo?: string };

type WithOptions = { colors: string; sizes: string; askSize: boolean; askText: string; askPhoto: boolean; preview: string };

export const TEXT_MAX = 120;

/** Letras da arte. O nome vai no pedido; os arquivos ficam em public/fontes (.ttf para o 3D, .woff2 para os botões). */
export const LETTERS = {
  cursiva: "Cursiva",
  delicada: "Delicada",
  classica: "Clássica",
  moderna: "Moderna",
  divertida: "Divertida",
  forte: "Forte",
} as const;
export type LetterId = keyof typeof LETTERS;
export const LETTER_IDS = Object.keys(LETTERS) as LetterId[];

/** Produtos em que a arte é editada na própria foto (lib/previa-3d). Cada campo é uma linha da arte. */
export type ArtField = { label: string; sample: string; max: number; optional?: boolean };
export type ArtKind = {
  label: string;
  fields: ArtField[];
  /** letra de partida */
  font: LetterId;
  /** para que cada letra combina neste produto */
  fits: Record<LetterId, string>;
};
export const PREVIEWS: Record<string, ArtKind> = {
  letreiro: {
    label: "Letreiro na parede",
    fields: [{ label: "Nome da marca", sample: "Bella Flor", max: 40 }, { label: "Frase de baixo", sample: "Estúdio de beleza", max: 50, optional: true }],
    font: "cursiva",
    fits: { cursiva: "Salão, doceria", delicada: "Estética, noivas", classica: "Advocacia, clínica", moderna: "Loja, escritório", divertida: "Lanchonete, infantil", forte: "Barbearia, oficina" },
  },
  plaquinha: {
    label: "Plaquinha de mesa",
    fields: [{ label: "Nome", sample: "Dra. Marina", max: 40 }, { label: "Profissão", sample: "Dentista", max: 50, optional: true }],
    font: "cursiva",
    fits: { cursiva: "Salão, manicure", delicada: "Esteticista, nutrição", classica: "Consultório, advocacia", moderna: "Escritório, engenharia", divertida: "Professora, pediatra", forte: "Barbeiro, personal" },
  },
  nome: {
    label: "Nome na parede",
    fields: [{ label: "Nome", sample: "Helena", max: 40 }],
    font: "cursiva",
    fits: { cursiva: "Quarto e festa", delicada: "Bebê, casamento", classica: "Sala, 15 anos", moderna: "Quarto de jovem", divertida: "Quarto infantil", forte: "Quarto gamer" },
  },
  palavra: {
    label: "Palavra de mesa",
    fields: [{ label: "Palavra", sample: "família", max: 30 }],
    font: "cursiva",
    fits: { cursiva: "Casa, presente", delicada: "Casamento", classica: "Sala, escritório", moderna: "Casa moderna", divertida: "Festa infantil", forte: "Loja, balcão" },
  },
  numero: {
    label: "Placa com número",
    fields: [{ label: "Número", sample: "128", max: 10 }, { label: "Rua ou nome da casa", sample: "Casa da Praça", max: 50, optional: true }],
    font: "moderna",
    fits: { cursiva: "Casa de campo", delicada: "Jardim, varanda", classica: "Casa clássica", moderna: "Fácil de ler", divertida: "Sítio, chácara", forte: "Ler de longe" },
  },
};

/** Junta as linhas da arte em um texto só, como vai no pedido: "Dra. Marina | Dentista". */
export const joinLines = (lines: string[]) => lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join(" | ");

function parseList(json: string | null | undefined): unknown[] {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function parseColors(json: string | null | undefined): ColorOption[] {
  return parseList(json).flatMap((c) => {
    const x = c as Partial<ColorOption> | null;
    if (!x || typeof x.name !== "string" || !x.name) return [];
    return [{ name: x.name, hex: isHex(x.hex) ? x.hex : "#cccccc", image: typeof x.image === "string" ? x.image : "", available: x.available !== false }];
  });
}

export function parseSizes(json: string | null | undefined): string[] {
  return parseList(json).filter((s): s is string => typeof s === "string" && !!s);
}

export const isHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);

/** Foto de capa: a primeira foto do produto ou, sem ela, a da primeira cor com foto. */
export function coverImage(p: { images: string; colors: string }): string | null {
  return parseImages(p.images)[0] ?? parseColors(p.colors).find((c) => c.image)?.image ?? null;
}

/** O cliente precisa passar pela página do produto antes de pôr no carrinho? */
export function hasOptions(p: WithOptions): boolean {
  return parseColors(p.colors).length > 0 || parseSizes(p.sizes).length > 0 || p.askSize || !!p.askText || p.askPhoto;
}

/** Todas as cores cadastradas estão marcadas como esgotadas. */
export function colorsSoldOut(p: { colors: string }): boolean {
  const colors = parseColors(p.colors);
  return colors.length > 0 && colors.every((c) => !c.available);
}

/** Resposta de /api/foto. */
export type PhotoResult = { ok: true; url: string } | { ok: false; error: string };

export const PHOTO_URL = /^\/uploads\/cliente-[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Confere a escolha do cliente com o cadastro. Usada no servidor, no pedido e pela Ana. */
export function checkChoice(p: WithOptions & { name: string }, raw: Choice): { choice: Choice } | { error: string } {
  const colors = parseColors(p.colors);
  const sizes = parseSizes(p.sizes);
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const choice: Choice = {};

  if (colors.length) {
    const c = colors.find((x) => same(x.name, raw.color ?? ""));
    const open = colors.filter((x) => x.available).map((x) => x.name).join(", ");
    if (!open) return { error: `“${p.name}” esgotou em todas as cores.` };
    if (!c) return { error: `Escolha a cor de “${p.name}”: ${open}.` };
    if (!c.available) return { error: `“${p.name}” na cor ${c.name} esgotou. Cores disponíveis: ${open}.` };
    choice.color = c.name;
  }
  if (sizes.length) {
    const s = sizes.find((x) => same(x, raw.size ?? ""));
    if (!s) return { error: `Escolha o tamanho de “${p.name}”: ${sizes.join(", ")}.` };
    choice.size = s;
  } else if (p.askSize) {
    const s = (raw.size ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!s) return { error: `Informe a medida de “${p.name}”, ex.: 50 x 30 cm.` };
    choice.size = s;
  }
  if (p.askText) {
    const v = (raw.text ?? "").replace(/\s+/g, " ").trim().slice(0, TEXT_MAX);
    if (!v) return { error: `Falta o texto de “${p.name}” (${p.askText}).` };
    choice.text = v;
  }
  if (p.askText && Object.hasOwn(PREVIEWS, p.preview)) {
    // Carrinho antigo não tem letra: vale a de partida, que era a única.
    const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const id = raw.font?.trim() ? LETTER_IDS.find((x) => same(plain(LETTERS[x]), plain(raw.font!))) : PREVIEWS[p.preview].font;
    if (!id) return { error: `Escolha a letra de “${p.name}”: ${Object.values(LETTERS).join(", ")}.` };
    choice.font = LETTERS[id];
  }
  // A foto nunca trava o pedido: o cliente também pode mandar pelo WhatsApp.
  if (p.askPhoto && raw.photo && PHOTO_URL.test(raw.photo)) choice.photo = raw.photo;
  return { choice };
}

/** Identifica a linha do carrinho: a mesma caneca em duas cores são duas linhas. */
export function lineKey(i: Choice & { id: number }): string {
  return JSON.stringify([i.id, i.color ?? "", i.size ?? "", i.text ?? "", i.photo ?? "", i.font ?? ""]);
}

/** "Cor: Azul · Tamanho: P" */
export function choiceText(c: Choice): string {
  return [c.color && `Cor: ${c.color}`, c.size && `Tamanho: ${c.size}`, c.text && `Texto: “${c.text}”`, c.font && `Letra: ${c.font}`].filter(Boolean).join(" · ");
}
