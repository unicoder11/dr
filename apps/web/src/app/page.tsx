import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";
import { bsak, formatBRL } from "@/lib/bsak";

export const metadata: Metadata = {
  title: `BSAK · ${formatBRL(bsak.entryFeeReais)} · R$ 700 mil garantidos`,
  description:
    "Campeonato brasileiro de kart amador. 20 minutos no asfalto, classificatória no seu estado e final em Betim/MG. Inscrição R$ 350.",
  openGraph: {
    title: "BSAK · R$ 700 mil garantidos",
    description: `Inscrição ${formatBRL(bsak.entryFeeReais)} · 20 min · final em Betim/MG`,
    images: [{ url: bsak.banner, width: 1200, height: 630, alt: "BSAK 2026" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BSAK · R$ 700 mil garantidos",
    description: `Inscrição ${formatBRL(bsak.entryFeeReais)} · classificatória no seu estado`,
    images: [bsak.banner],
  },
};

export default function HomePage() {
  return <HomeClient />;
}
