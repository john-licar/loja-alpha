/** Onde cada linha ficou na imagem, em % da largura e da altura. */
export type Spot = { x: number; y: number; w: number; h: number; empty: boolean };
export type Preview3D = {
  /** Baixa a letra, se ainda não veio. */
  load(font: string): Promise<void>;
  /** `text` vazio esconde a linha, mas guarda o lugar dela usando `ghost` como medida. */
  draw(lines: { text: string; ghost: string }[], color: { name: string; hex: string }, font: string): { spots: Spot[]; missing: boolean };
  dispose(): void;
};
export function createPreview(canvas: HTMLCanvasElement, kind: string, font: string, onLost: () => void): Promise<Preview3D>;
