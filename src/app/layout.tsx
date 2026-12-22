import AutoClose from "@/components/AutoClose";
import AuthSync from "@/components/AuthSync";
import SwRegister from "@/components/SwRegister";
import AvisoMarca from "@/components/AvisoMarca";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFlotante from "@/components/WhatsAppFlotante";

const SITE = "https://centroconexionesvincorai.vercel.app";
const DESC = "Fichas, tarjetas y guías de psicología clínica y apoyo de maestra sombra, creadas por una psicóloga. Descarga inmediata.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Vincorai, Centro de Conexiones", template: "%s · Vincorai" },
  description: DESC,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Vincorai", locale: "es_PE", title: "Vincorai, Centro de Conexiones", description: DESC, images: [{ url: "/images/logo-vincorai-completo.png" }] },
  twitter: { card: "summary", title: "Vincorai, Centro de Conexiones", description: DESC, images: ["/images/logo-vincorai-completo.png"] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#FFF8E9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Nunito:wght@400;600;700;800;900&display=swap" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL@20..48,400..600,0..1&display=swap" />
      </head>
      <body><AutoClose /><AuthSync /><SwRegister />
        <AvisoMarca />
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFlotante />
      </body>
    </html>
  );
}
