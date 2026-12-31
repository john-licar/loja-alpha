import Link from "@/components/link";
import { MapPin, Store } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { prettyPhone } from "@/lib/format";
import { InstagramIcon, WhatsAppIcon } from "./icons";
import { Partners } from "./partners";

export async function Footer() {
  const s = await getSettings();
  const cities = s.cities.split(",").map((c) => c.trim()).filter(Boolean);

  const seller = [s.companyName, s.companyDoc && `${s.companyDoc.length > 14 ? "CNPJ" : "CPF"} ${s.companyDoc}`, s.companyAddress, s.companyEmail].filter(Boolean).join(" · ");

  return (
    <>
    <Partners storeName={s.storeName} />
    <footer className="ftr">
      <div className="wrap ftr-grid">
        <div className="ftr-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" width={48} height={48} />
          <strong style={{ fontSize: 16 }}>{s.storeName}</strong>
          <p className="muted">Produtos personalizados e ofertas selecionadas, com entrega em Santa Inês e região.</p>
        </div>
        <div>
          <h3>Atendimento</h3>
          <ul>
            <li>
              <WhatsAppIcon width={16} height={16} />
              <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener">
                {prettyPhone(s.whatsapp)}
              </a>
            </li>
            <li>
              <InstagramIcon width={16} height={16} />
              <a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noopener">
                @{s.instagram}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h3>Onde entregamos</h3>
          <ul>
            {cities.map((c) => (
              <li key={c}>
                <MapPin />
                {c}
              </li>
            ))}
            {s.pickup && <li><Store />Retirada na loja, sem taxa</li>}
          </ul>
        </div>
        <div>
          <h3>Loja</h3>
          <ul>
            <li><Link href="/empresa">Sobre a empresa</Link></li>
            <li><Link href="/compras">Minhas compras</Link></li>
            <li><Link href="/busca">Todos os produtos</Link></li>
            <li><Link href="/busca?tipo=loja">Produtos AlphaStore</Link></li>
            <li><Link href="/busca?tipo=parceiros">Ofertas de parceiros</Link></li>
            <li><Link href="/trocas">Trocas, devoluções e garantia</Link></li>
            <li><Link href="/privacidade">Privacidade e cookies</Link></li>
          </ul>
        </div>
      </div>
      <div className="wrap ftr-bottom">
        {seller && <span style={{ width: "100%", overflowWrap: "anywhere" }}>{seller}</span>}
        <span>
          © {new Date().getFullYear()} {s.storeName}. Ofertas de parceiros (Amazon, Mercado Livre, Shopee e outras) são vendidas e entregues por essas lojas; podemos receber comissão pelas compras feitas pelos nossos links.
        </span>
      </div>
    </footer>
    </>
  );
}
