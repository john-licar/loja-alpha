/* Pix direto na conta da loja: monta o "copia e cola" (BR Code do Banco Central) com o valor do pedido. */

export const PIX_TYPES: Record<string, string> = {
  ALEATORIA: "Chave aleatória",
  CNPJ: "CNPJ",
  CELULAR: "Celular",
  EMAIL: "E-mail",
  CPF: "CPF",
};

export type PixInfo = { payload: string; total: number; qr: { size: number; d: string } };

/** Prazo para pagar que o cliente vê na tela do pedido. Passou disso, o painel avisa; quem cancela é a loja. */
export const PAY_HOURS = 24;

export const isPix = (payment: string) => /^\s*pix\b/i.test(payment);

function validCpf(d: string) {
  if (!/^\d{11}$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  const digit = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(d[i]) * (n + 1 - i);
    return ((sum * 10) % 11) % 10;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}

/** Deixa a chave no formato que os bancos esperam; null se não parecer uma chave desse tipo. */
export function normalizePixKey(type: string, raw: string): string | null {
  const v = raw.trim();
  const digits = v.replace(/\D/g, "");
  switch (type) {
    case "CPF":
      return validCpf(digits) ? digits : null;
    case "CNPJ": {
      const c = v.toUpperCase().replace(/[^0-9A-Z]/g, ""); // CNPJ novo pode ter letras
      return /^[0-9A-Z]{12}\d{2}$/.test(c) ? c : null;
    }
    case "CELULAR": {
      const n = digits.startsWith("55") && digits.length === 13 ? digits.slice(2) : digits;
      return /^[1-9]\d9\d{8}$/.test(n) ? `+55${n}` : null;
    }
    case "EMAIL":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 77 ? v.toLowerCase() : null;
    case "ALEATORIA":
      return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v.toLowerCase() : null;
    default:
      return null;
  }
}

/** CPF ou CNPJ com os dígitos conferidos e já formatado; null se estiver errado. */
export function formatDoc(raw: string): string | null {
  const v = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (v.length === 11) return validCpf(v) ? v.replace(/^(.{3})(.{3})(.{3})(..)$/, "$1.$2.$3-$4") : null;
  if (!/^[0-9A-Z]{12}\d{2}$/.test(v) || /^(.)\1+$/.test(v)) return null;
  const digit = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += (v.charCodeAt(i) - 48) * (((n - 1 - i) % 8) + 2);
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  return digit(12) === Number(v[12]) && digit(13) === Number(v[13]) ? v.replace(/^(..)(.{3})(.{3})(.{4})(..)$/, "$1.$2.$3/$4-$5") : null;
}

/** Só letras sem acento, números e espaço, no tamanho que o padrão permite. */
export const pixText = (s: string, max: number) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();

/** CRC-16/CCITT-FALSE, que fecha o código e deixa o banco perceber se ele foi copiado errado. */
export function crc16(s: string) {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function pixPayload(o: { key: string; name: string; city: string; cents?: number; txid?: string }) {
  const f = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
  const body =
    f("00", "01") +
    f("26", f("00", "br.gov.bcb.pix") + f("01", o.key)) +
    f("52", "0000") +
    f("53", "986") +
    (o.cents ? f("54", (o.cents / 100).toFixed(2)) : "") +
    f("58", "BR") +
    f("59", pixText(o.name, 25)) +
    f("60", pixText(o.city, 15)) +
    f("62", f("05", (o.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***")) +
    "6304";
  return body + crc16(body);
}
