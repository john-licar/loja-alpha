import type { Metadata } from "next";
import { MapPin, Navigation, Store } from "lucide-react";
import Link from "@/components/link";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { Partners } from "@/components/partners";
import { getSettings } from "@/lib/settings";
import { prettyPhone } from "@/lib/format";
import "./empresa.css";

export const metadata: Metadata = {
  title: "Sobre a empresa",
  description: "Conheça a equipe da AlphaStore, o que fazemos e onde estamos, em Santa Inês, Maranhão.",
  openGraph: { images: ["/equipe.webp"] },
};
export const dynamic = "force-dynamic";

const SERVICES = [
  ["Letreiros e placas", "Letreiros, plaquinhas, nomes e números em PVC para empresas e para casa."],
  ["Adesivos", "Vinil recortado ou impresso para vitrines, fachadas e embalagens."],
  ["Papelaria", "Cartões de visita, convites, carimbos e crachás."],
  ["Brindes", "Canecas, chaveiros e squeezes com a sua arte, nome ou foto."],
];

/** Página institucional: fica fora da loja, sem busca nem carrinho. */
export default async function CompanyPage() {
  const s = await getSettings();
  const cities = s.cities.split(",").map((c) => c.trim()).filter(Boolean);
  // Sem endereço em Configurações, o mapa mostra só a cidade.
  const place = encodeURIComponent(s.companyAddress || "Santa Inês, Maranhão, Brasil");
  const zap = `https://wa.me/${s.whatsapp}`;

  return (
    <div className="emp">
      <header className="emp-top">
        <div className="wrap">
          <Link href="/empresa" className="emp-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="" width={44} height={44} />
            <span className="brand-name">Alpha<b>Store</b></span>
          </Link>
          <nav aria-label="Nesta página">
            <a href="#servicos">O que fazemos</a>
            <a href="#localizacao">Localização</a>
          </nav>
          <Link href="/" className="btn btn-primary"><Store aria-hidden="true" /> Ir para a loja</Link>
        </div>
      </header>

      <main>
        <section className="wrap emp-hero">
          <div>
            <h1>As pessoas por trás da {s.storeName}</h1>
            <p>Somos uma gráfica de Santa Inês, no Maranhão. Criamos letreiros, adesivos, papelaria e brindes personalizados para empresas, festas e casas da região.</p>
            <div className="emp-cta">
              <a className="btn btn-primary btn-lg" href={zap} target="_blank" rel="noopener"><WhatsAppIcon width={20} height={20} /> Falar com a equipe</a>
              <a className="btn btn-outline btn-lg" href="#localizacao"><MapPin aria-hidden="true" /> Onde estamos</a>
            </div>
          </div>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/equipe.webp" alt="Equipe da empresa reunida na confraternização, em frente ao painel com a marca Alpha" width={720} height={780} />
            <figcaption>Nossa equipe na confraternização</figcaption>
          </figure>
        </section>

        <section id="servicos" className="emp-services">
          <div className="wrap">
            <h2>O que fazemos</h2>
            <dl>
              {SERVICES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
            </dl>
          </div>
        </section>

        <Partners storeName={s.storeName} />

        <section id="localizacao" className="wrap emp-place">
          <div className="emp-info">
            <h2>Onde estamos</h2>
            <ul>
              <li>
                <MapPin aria-hidden="true" />
                <div><strong>{s.companyAddress || "Santa Inês, Maranhão"}</strong>{!s.companyAddress && <span>Peça o endereço pelo WhatsApp antes de vir.</span>}</div>
              </li>
              <li>
                <WhatsAppIcon width={20} height={20} />
                <div><strong>WhatsApp</strong><a href={zap} target="_blank" rel="noopener">{prettyPhone(s.whatsapp)}</a></div>
              </li>
              <li>
                <InstagramIcon width={20} height={20} />
                <div><strong>Instagram</strong><a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noopener">@{s.instagram}</a></div>
              </li>
              <li>
                <Store aria-hidden="true" />
                <div><strong>Cidades atendidas</strong><span>{cities.join(", ")}</span></div>
              </li>
            </ul>
            <a className="btn btn-dark" href={`https://www.google.com/maps/search/?api=1&query=${place}`} target="_blank" rel="noopener"><Navigation aria-hidden="true" /> Abrir no Google Maps</a>
          </div>
          <iframe title={`Mapa: ${s.companyAddress || "Santa Inês, Maranhão"}`} src={`https://www.google.com/maps?q=${place}&z=${s.companyAddress ? 17 : 13}&hl=pt-BR&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </section>
      </main>

      <footer className="emp-foot">
        <div className="wrap">
          <span>© {new Date().getFullYear()} {s.storeName}{s.companyDoc && ` · ${s.companyDoc.length > 14 ? "CNPJ" : "CPF"} ${s.companyDoc}`}</span>
          <Link href="/privacidade">Privacidade e cookies</Link>
        </div>
      </footer>
    </div>
  );
}
