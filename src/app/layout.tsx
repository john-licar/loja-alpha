import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { LoadingProvider } from "@/components/loading";
import "./globals.css";
import "./efeitos.css";
import "./celular.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "AlphaStore | Personalizados e ofertas em Santa Inês", template: "%s | AlphaStore" },
  description:
    "Canecas, adesivos, papelaria e brindes personalizados, além de ofertas selecionadas. Pedido pelo WhatsApp e entrega em Santa Inês e região.",
  icons: { icon: "/logo.jpg", apple: "/logo.jpg" },
  openGraph: { siteName: "AlphaStore", locale: "pt_BR", type: "website", images: ["/logo.jpg"] },
};

export const viewport: Viewport = { themeColor: "#0b0b0b", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={sans.variable} suppressHydrationWarning>
      <body>
        <LoadingProvider>{children}</LoadingProvider>
      </body>
    </html>
  );
}
