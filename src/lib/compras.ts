import "server-only";
import { cookies } from "next/headers";

/* Compras feitas neste aparelho: um cookie só com os códigos secretos dos pedidos, sem nome nem endereço.
   Quando a loja tiver login, a lista passa a vir do perfil do cliente. */
const COOKIE = "alpha_compras";
const MAX = 40;
export const TOKEN = /^[\w-]{22}$/;

export async function myTokens(): Promise<string[]> {
  return ((await cookies()).get(COOKIE)?.value ?? "").split(".").filter((t) => TOKEN.test(t)).slice(0, MAX);
}

/** Só funciona em ação do servidor ou rota de API (a página não pode gravar cookie). */
export async function addToken(token: string) {
  if (!TOKEN.test(token)) return;
  const list = [token, ...(await myTokens()).filter((t) => t !== token)].slice(0, MAX);
  (await cookies()).set(COOKIE, list.join("."), {
    httpOnly: true,
    sameSite: "lax",
    secure: (process.env.SITE_URL ?? "").startsWith("https://"),
    path: "/",
    maxAge: 400 * 86_400, // o máximo que os navegadores aceitam
  });
}