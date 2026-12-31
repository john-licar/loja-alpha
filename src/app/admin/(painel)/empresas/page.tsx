import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isExample } from "@/lib/empresas";
import { deleteCompany, deleteExamples } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { CompanyForm } from "./company-form";
import { StripForm } from "./strip-form";

export default async function CompaniesAdmin() {
  const [s, all] = await Promise.all([getSettings(), prisma.company.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }] })]);
  const examples = all.filter((c) => isExample(c.name)).length;
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Empresas</h1>
          <p>Faixa animada da página inicial e principais parceiras, acima do rodapé: as 6 primeiras da ordem que tiverem logo.</p>
        </div>
      </div>
      {examples > 0 && (
        <div className="alert alert-info" style={{ flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <span>{examples === 1 ? "Há 1 empresa inventada" : `Há ${examples} empresas inventadas`} de modelo. Troque pelas de verdade antes de publicar a loja.</span>
          <form action={deleteExamples}>
            <ConfirmButton className="btn btn-outline btn-sm" confirmLabel="Confirmar">Apagar os exemplos</ConfirmButton>
          </form>
        </div>
      )}
      <StripForm s={{ on: s.companiesOn, title: s.companiesTitle, text: s.companiesText, style: s.companiesStyle, speed: s.companiesSpeed }} items={all.filter((c) => c.active)} />
      <section className="panel">
        <div className="panel-head"><h2>Nova empresa</h2></div>
        <div className="panel-body"><CompanyForm /></div>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Empresas cadastradas</h2><span className="muted num" style={{ fontSize: 13 }}>{all.length}</span></div>
        <div className="panel-body co-list">
          {all.map((c) => (
            <details key={c.id}>
              <summary>
                <span className="co-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.logo ? <img src={c.logo} alt="" /> : c.name.charAt(0)}
                </span>
                <strong>{c.name}</strong>
                <span className={`status status-${c.active ? "on" : "off"}`}>{c.active ? "Na faixa" : "Oculta"}</span>
                <span className="co-edit">Editar</span>
              </summary>
              <CompanyForm company={c} />
              <form action={deleteCompany}>
                <input type="hidden" name="id" value={c.id} />
                <ConfirmButton ariaLabel={`Excluir ${c.name}`} confirmLabel="Confirmar exclusão"><Trash2 aria-hidden="true" /> Excluir</ConfirmButton>
              </form>
            </details>
          ))}
          {!all.length && <p className="muted">Nenhuma empresa ainda. A faixa aparece na loja quando houver pelo menos uma.</p>}
        </div>
      </section>
    </>
  );
}
