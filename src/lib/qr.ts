import "server-only";
import qrcode from "qrcode-generator";

/** QR Code como um traçado de SVG: `size` módulos de lado, já com a margem branca que a câmera precisa. */
export function qrPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const margin = 4;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!qr.isDark(y, x)) continue;
      const from = x;
      while (x + 1 < n && qr.isDark(y, x + 1)) x++;
      d += `M${from + margin} ${y + margin}h${x - from + 1}v1h-${x - from + 1}z`;
    }
  }
  return { size: n + margin * 2, d };
}
