import Link from "next/link";

export default function NotFound() {
  return (
    <div className="login">
      <div className="panel done" style={{ maxWidth: 420 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="AlphaStore" width={64} height={64} style={{ borderRadius: 10 }} />
        <h1>Página não encontrada</h1>
        <p>O produto ou a página que você procurou não existe mais ou mudou de endereço.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          <Link href="/" className="btn btn-primary">Ir para a loja</Link>
          <Link href="/busca" className="btn btn-outline">Ver produtos</Link>
        </div>
      </div>
    </div>
  );
}
