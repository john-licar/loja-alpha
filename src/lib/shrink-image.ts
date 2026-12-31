/**
 * Diminui fotos grandes no próprio aparelho antes do envio (fotos de celular passam fácil de 5 MB).
 * Se o navegador não conseguir abrir a imagem, devolve o arquivo original e o servidor decide.
 */
export async function shrinkImage(file: File, maxSide: number, keepBelow: number): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size <= keepBelow) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // PNG transparente vira fundo branco, como na loja
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
