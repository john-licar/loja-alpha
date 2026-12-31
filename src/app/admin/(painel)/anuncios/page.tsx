import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { deleteAd } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { AdForm } from "./ad-form";

export default async function AdsAdmin() {
  const ads = await prisma.ad.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }] });
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Anúncios</h1>
          <p>Passam no carrossel da página inicial, depois do banner principal e antes das promoções dos produtos.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Novo anúncio</h2>
        </div>
        <div className="panel-body">
          <AdForm />
        </div>
      </section>
      {ads.map((ad) => (
        <section className="panel" key={ad.id}>
          <div className="panel-head">
            <h2>{ad.title}</h2>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className={`status status-${ad.active ? "on" : "off"}`}>{ad.active ? "No ar" : "Pausado"}</span>
              <form action={deleteAd}>
                <input type="hidden" name="id" value={ad.id} />
                <ConfirmButton ariaLabel={`Excluir ${ad.title}`} confirmLabel="Excluir?">
                  <Trash2 aria-hidden="true" />
                </ConfirmButton>
              </form>
            </div>
          </div>
          <div className="panel-body">
            <AdForm ad={ad} />
          </div>
        </section>
      ))}
      {ads.length === 0 && <p className="muted">Nenhum anúncio criado ainda. Enquanto isso, o carrossel mostra o banner e os produtos em promoção.</p>}
    </>
  );
}
