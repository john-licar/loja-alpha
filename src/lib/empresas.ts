/** Faixa de empresas atendidas (página inicial) e as opções dela no painel. */
export const STRIP_STYLES = {
  FAIXA: { label: "Faixa", hint: "Uma fileira que passa sem parar" },
  DUAS: { label: "Duas fileiras", hint: "Uma vai e a outra vem" },
  DESTAQUE: { label: "Destaque", hint: "A empresa do meio cresce" },
} as const;
export type StripStyle = keyof typeof STRIP_STYLES;

/** Pixels por segundo. */
export const STRIP_SPEEDS = { CALMA: 26, NORMAL: 46, RAPIDA: 84 } as const;
export const SPEED_LABELS = { CALMA: "Calma", NORMAL: "Normal", RAPIDA: "Rápida" } as const;
export type StripSpeed = keyof typeof STRIP_SPEEDS;

export const stripStyle = (v: string): StripStyle => (Object.hasOwn(STRIP_STYLES, v) ? (v as StripStyle) : "FAIXA");
export const stripSpeed = (v: string): StripSpeed => (Object.hasOwn(STRIP_SPEEDS, v) ? (v as StripSpeed) : "NORMAL");

/** Ramos: definem o desenho mostrado quando a empresa não tem logo. */
export const TRADES: Record<string, string> = {
  LOJA: "Loja ou comércio",
  PADARIA: "Padaria ou café",
  RESTAURANTE: "Restaurante",
  SAUDE: "Clínica ou farmácia",
  ESCOLA: "Escola",
  ACADEMIA: "Academia",
  PET: "Pet shop",
  BELEZA: "Salão ou barbearia",
  OBRA: "Construção",
  CARRO: "Oficina ou transporte",
  OUTRO: "Outro",
};

export type Company = { id: number; name: string; logo: string; link: string; trade: string };

/** Empresas inventadas que vieram de modelo. */
export const isExample = (name: string) => /\bexemplo$/i.test(name.trim());
