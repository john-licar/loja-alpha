import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { cityList } from "@/lib/delivery";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const s = await getSettings();
  return (
    <CartView
      pixOn={!!s.pixKey}
      rules={{ freeShippingMin: s.freeShippingMin, discountMin: s.discountMin, discountPercent: s.discountPercent }}
      cities={cityList(s)}
      otherCities={s.otherCities}
      pickup={s.pickup}
      storeAddress={s.companyAddress}
      payments={s.paymentMethods.split(",").map((c) => c.trim()).filter(Boolean)}
    />
  );
}
