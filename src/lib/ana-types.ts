// Formato da conversa entre o chat da Ana (navegador) e /api/ana (servidor).
import type { Choice } from "./options";
import type { PixInfo } from "./pix";

export type AnaTurn = { role: "user" | "assistant"; text: string };

export type AnaCard = {
  id: number;
  slug: string;
  name: string;
  price: number; // centavos
  image: string | null;
  category: string | null;
  maxQty: number | null;
  own: boolean;
  /** precisa escolher cor, tamanho ou foto na página do produto */
  options: boolean;
  offer: { href: string; label: string } | null;
};

export type AnaCartChange = { item: AnaCard; qty: number; choice: Choice };

export type AnaReply = {
  text: string;
  cards: AnaCard[];
  cart: AnaCartChange[];
  checkout: boolean;
  order: { code: string; url: string; waUrl: string; pix: PixInfo | null } | null;
  /** true quando respondeu sem a IA (chave ausente ou falha) */
  basic: boolean;
};
