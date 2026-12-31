import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { couponState } from "@/lib/coupon";
import { deleteCoupon } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { CouponForm } from "./coupon-form";

export default async function CouponsAdmin() {
  const coupons = await prisma.coupon.findMany({ orderBy: { id: "desc" } });
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Cupons</h1>
          <p>O cliente digita o código no carrinho. O cupom não soma com o desconto automático da loja: vale o maior dos dois. O de frete grátis vale para as cidades com taxa definida.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Novo cupom</h2>
        </div>
        <div className="panel-body">
          <CouponForm />
        </div>
      </section>
      {coupons.map((c) => {
        const off = couponState(c);
        return (
          <section className="panel" key={c.id}>
            <div className="panel-head">
              <div>
                <h2>{c.code}</h2>
                <span className="muted num" style={{ fontSize: 13 }}>
                  {c.uses} {c.uses === 1 ? "pedido usou" : "pedidos usaram"}{c.maxUses > 0 && ` de ${c.maxUses}`}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className={`status status-${off ? "off" : "on"}`}>{off ?? "Valendo"}</span>
                <form action={deleteCoupon}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton ariaLabel={`Excluir cupom ${c.code}`} confirmLabel="Excluir?">
                    <Trash2 aria-hidden="true" />
                  </ConfirmButton>
                </form>
              </div>
            </div>
            <div className="panel-body">
              <CouponForm coupon={c} />
            </div>
          </section>
        );
      })}
      {coupons.length === 0 && <p className="muted">Nenhum cupom criado ainda.</p>}
    </>
  );
}
