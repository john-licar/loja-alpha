import { categoryIcon } from "./icons";

/** Foto do produto ou um marcador neutro com o ícone da categoria. */
export function ProductImage({
  src,
  alt,
  categorySlug,
  priority,
}: {
  src: string | null | undefined;
  alt: string;
  categorySlug?: string | null;
  priority?: boolean;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" />;
  }
  const Icon = categoryIcon(categorySlug);
  return (
    <div className="ph" role="img" aria-label={`${alt} (sem foto)`}>
      <Icon aria-hidden="true" />
    </div>
  );
}
