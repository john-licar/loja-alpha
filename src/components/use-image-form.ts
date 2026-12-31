"use client";

import { startTransition, useState } from "react";
import { shrinkImage } from "@/lib/shrink-image";

// O servidor aceita 8 MB por envio (next.config.mjs) e 5 MB por imagem (lib/admin.ts).
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_TOTAL = 7.5 * 1024 * 1024;

/**
 * Envio de formulário com imagens: diminui as grandes antes de mandar e,
 * se ainda assim não couberem, avisa na tela em vez de deixar o envio falhar.
 */
export function useImageForm(action: (fd: FormData) => void, maxSide: number) {
  const [preparing, setPreparing] = useState(false);
  const [imageError, setImageError] = useState("");

  async function submit(form: HTMLFormElement) {
    if (preparing) return;
    setPreparing(true);
    setImageError("");
    const fd = new FormData();
    let total = 0;
    let heavy = "";
    for (const [k, v] of [...new FormData(form).entries()]) {
      if (!(v instanceof File) || !v.size) {
        fd.append(k, v);
        continue;
      }
      const img = await shrinkImage(v, maxSide, 400 * 1024);
      total += img.size;
      if (img.size > MAX_IMAGE && !heavy) heavy = v.name;
      fd.append(k, img);
    }
    setPreparing(false);
    if (heavy) return setImageError(`Não conseguimos diminuir a imagem “${heavy}”. Use uma imagem JPG ou PNG de até 5 MB.`);
    if (total > MAX_TOTAL) return setImageError("São muitas imagens de uma vez. Salve com menos fotos e depois adicione o resto.");
    startTransition(() => action(fd));
  }

  return { submit, preparing, imageError };
}
