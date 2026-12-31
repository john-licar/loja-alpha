import { Suspense } from "react";
import { CartProvider } from "@/components/cart";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { AnaChat } from "@/components/ana-chat";
import { BottomNav } from "@/components/mobile-nav";
import { CookieNotice } from "@/components/cookie-notice";
import { Intro, StoreEffects } from "@/components/store-effects";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Intro />
      <Header />
      <main>{children}</main>
      <Footer />
      <Suspense>
        <BottomNav />
      </Suspense>
      <AnaChat />
      <CookieNotice />
      <StoreEffects />
    </CartProvider>
  );
}
