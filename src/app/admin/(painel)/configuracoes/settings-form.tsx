"use client";

import { useActionState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { Setting } from "@prisma/client";
import { useBusy } from "@/components/loading";
import { useImageForm } from "@/components/use-image-form";
import { saveSettings, type FormState } from "../../actions";
import { centsToInput, prettyPhone } from "@/lib/format";
import { PIX_TYPES } from "@/lib/pix";
import { cityList } from "@/lib/delivery";
import { CityFees } from "./city-fees";

export function SettingsForm({ s }: { s: Setting }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  const { submit, preparing, imageError } = useImageForm(action, 2000);
  const saving = pending || preparing;
  const error = imageError || state.error;
  useBusy(saving, "Salvando configurações");

  return (
    <form
      className="adm-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      <div className="stack">
        <section className="panel">
          <div className="panel-head"><h2>Loja e contato</h2></div>
          <div className="panel-body form">
            <div className="form-row">
              <label className="field">
                <span>Nome da loja</span>
                <input name="storeName" defaultValue={s.storeName} />
              </label>
              <label className="field">
                <span>WhatsApp que recebe os pedidos</span>
                <input name="whatsapp" defaultValue={prettyPhone(s.whatsapp)} inputMode="tel" />
              </label>
            </div>
            <label className="field">
              <span>Instagram</span>
              <input name="instagram" defaultValue={s.instagram ? `@${s.instagram}` : ""} />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Quem vende</h2>
            <span className={`status status-${s.companyDoc && s.companyAddress && s.companyEmail ? "on" : "off"}`}>{s.companyDoc && s.companyAddress && s.companyEmail ? "Completo" : "Incompleto"}</span>
          </div>
          <div className="panel-body form">
            <div className="form-row">
              <label className="field">
                <span>Nome completo ou da empresa</span>
                <input name="companyName" defaultValue={s.companyName} autoComplete="off" />
              </label>
              <label className="field">
                <span>CPF ou CNPJ</span>
                <input name="companyDoc" defaultValue={s.companyDoc} autoComplete="off" />
              </label>
            </div>
            <label className="field">
              <span>Endereço</span>
              <input name="companyAddress" defaultValue={s.companyAddress} autoComplete="off" placeholder="Rua, número, bairro, cidade, CEP" />
            </label>
            <div className="form-row">
              <label className="field">
                <span>E-mail de atendimento</span>
                <input name="companyEmail" type="email" defaultValue={s.companyEmail} autoComplete="off" />
              </label>
              <label className="field">
                <span>Prazo de produção</span>
                <input name="leadTime" defaultValue={s.leadTime} placeholder="Ex.: 3 dias úteis" />
              </label>
            </div>
            <small className="muted">
              A lei pede esses dados em loja virtual. Eles ficam públicos no rodapé e na página Trocas, devoluções e garantia.
            </small>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Entrega</h2></div>
          <div className="panel-body form">
            <CityFees cities={cityList(s)} />
            <label className="check"><input type="checkbox" name="otherCities" defaultChecked={s.otherCities} /> Aceitar pedidos de outras cidades, com frete a combinar</label>
            <label className="check"><input type="checkbox" name="pickup" defaultChecked={s.pickup} /> Permitir retirada na loja, sem taxa</label>
            <label className="field">
              <span>Entrega grátis em compras acima de (R$)</span>
              <input name="freeShippingMin" inputMode="decimal" defaultValue={centsToInput(s.freeShippingMin)} />
              <small>Vale para as cidades com taxa. 0 = desligado.</small>
            </label>
            <label className="field">
              <span>Formas de pagamento <em>(separe por vírgula)</em></span>
              <input name="paymentMethods" defaultValue={s.paymentMethods} />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Ensinar a Ana</h2></div>
          <div className="panel-body form">
            <label className="field">
              <span>O que a Ana precisa saber sobre a loja</span>
              <textarea
                name="anaNotes"
                defaultValue={s.anaNotes}
                maxLength={6000}
                rows={9}
                placeholder={"Escreva uma informação por linha. Ex.:\nInstalamos letreiros em Santa Inês por R$ 50.\nFazemos placa em acrílico sob encomenda.\nO PVC das nossas placas tem 10 mm."}
              />
              <small>Ela já conhece os produtos cadastrados e o básico dos materiais. O que você escrever aqui vale mais. Não coloque senhas nem dados que o cliente não possa ver.</small>
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Receber por Pix</h2>
            <span className={`status status-${s.pixKey ? "on" : "off"}`}>{s.pixKey ? "Ligado" : "Desligado"}</span>
          </div>
          <div className="panel-body form">
            <div className="form-row">
              <label className="field">
                <span>Tipo da chave</span>
                <select name="pixKeyType" defaultValue={s.pixKeyType} key={s.pixKeyType}>
                  {Object.entries(PIX_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Chave Pix <em>(vazia = desligado)</em></span>
                <input name="pixKey" defaultValue={s.pixKey} autoComplete="off" spellCheck={false} />
              </label>
            </div>
            <div className="form-row">
              <label className="field">
                <span>Nome do titular da conta</span>
                <input name="pixName" defaultValue={s.pixName} autoComplete="off" />
              </label>
              <label className="field">
                <span>Cidade</span>
                <input name="pixCity" defaultValue={s.pixCity} autoComplete="off" />
              </label>
            </div>
            <small className="muted">
              O cliente vê esses dados ao pagar; por isso, prefira chave aleatória ou CNPJ. O dinheiro cai direto na sua conta: confira no app do banco antes de marcar o pedido como pago.
            </small>
          </div>
        </section>

        {/* A faixa do topo saiu da loja; o texto salvo é preservado. */}
        <input type="hidden" name="announcement" defaultValue={s.announcement} />

        <section className="panel">
          <div className="panel-head"><h2>Banner da página inicial</h2></div>
          <div className="panel-body form">
            <label className="field">
              <span>Título</span>
              <input name="bannerTitle" defaultValue={s.bannerTitle} />
            </label>
            <label className="field">
              <span>Texto de apoio</span>
              <input name="bannerSubtitle" defaultValue={s.bannerSubtitle} />
            </label>
            <div className="form-row">
              <label className="field">
                <span>Texto do botão</span>
                <input name="bannerCta" defaultValue={s.bannerCta} />
              </label>
              <label className="field">
                <span>Link do botão</span>
                <input name="bannerLink" defaultValue={s.bannerLink} placeholder="/busca?categoria=canecas" />
              </label>
            </div>
            <input type="hidden" name="bannerImage" value={s.bannerImage} />
            {s.bannerImage && (
              <div style={{ display: "grid", gap: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.bannerImage} alt="Banner atual" style={{ borderRadius: 8, maxHeight: 160, objectFit: "cover", width: "100%" }} />
                <label className="check"><input type="checkbox" name="removeBanner" /> Remover imagem e usar o banner vermelho padrão</label>
              </div>
            )}
            <label className="field">
              <span>Imagem de fundo <em>(opcional, horizontal, ex.: 1600 × 600)</em></span>
              <input type="file" name="bannerFile" accept="image/*" />
            </label>
          </div>
        </section>
      </div>

      <div className="stack">
        <section className="panel">
          <div className="panel-head"><h2>Desconto progressivo</h2></div>
          <div className="panel-body form">
            <label className="field">
              <span>Desconto (%)</span>
              <input name="discountPercent" type="number" min={0} max={90} defaultValue={s.discountPercent} />
              <small>0 = sem desconto.</small>
            </label>
            <label className="field">
              <span>Para compras acima de (R$)</span>
              <input name="discountMin" inputMode="decimal" defaultValue={centsToInput(s.discountMin)} />
            </label>
            <small className="muted">Ex.: 5% acima de R$ 100,00. O carrinho mostra quanto falta para o cliente ganhar o desconto.</small>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {error}</div>
        )}
        {state.ok && !error && (
          <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>
        )}
        <button className="btn btn-primary btn-lg" disabled={saving}>
          {saving ? "Salvando..." : "Salvar configurações"}
        </button>
      </div>
    </form>
  );
}
