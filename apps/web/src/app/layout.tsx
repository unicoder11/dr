import type { Metadata } from "next";
import { Anton, Montserrat } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  GoogleTagManager,
  GoogleTagManagerNoscript,
} from "@/components/seo/GoogleTagManager";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display-face",
});

const body = Montserrat({
  subsets: ["latin"],
  variable: "--font-body-face",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "BSAK · DESAFIOS REAIS",
    template: "%s · DESAFIOS REAIS",
  },
  description:
    "BSAK — campeonato brasileiro de kart amador. Inscrição R$ 350, classificatória no seu estado e final em Betim/MG com R$ 700 mil garantidos.",
  metadataBase: new URL(getSiteUrl()),
  openGraph: {
    title: "BSAK · R$ 700 mil garantidos",
    description: "Inscrição R$ 350 · Time attack de 2 voltas · final em Betim/MG",
    images: [{ url: "/brand/diogo-305.jpg" }],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <GoogleTagManager />
      </head>
      <body className={`${display.variable} ${body.variable} font-body antialiased bg-racing text-white`}>
        <GoogleTagManagerNoscript />
        <JsonLd data={organizationJsonLd()} />
        <AuthProvider>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
