import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";
import { brand } from "@/lib/brand";
import { bsak, formatBRL } from "@/lib/bsak";

export const metadata: Metadata = {
  title: `BSAK · ${formatBRL(bsak.entryFeeReais)} · R$ 700 mil garantidos`,
  description:
    "Campeonato brasileiro de kart amador. Time attack de 2 voltas, classificatória no seu estado e final em Betim/MG. Inscrição R$ 350.",
  openGraph: {
    title: "BSAK · R$ 700 mil garantidos",
    description: `Inscrição ${formatBRL(bsak.entryFeeReais)} · Time attack de 2 voltas · final em Betim/MG`,
    images: [
      {
        url: brand.images.hero,
        width: 1024,
        height: 576,
        alt: `${brand.influencers.diogo305.name} · BSAK · Desafios Reais`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BSAK · R$ 700 mil garantidos",
    description: `Inscrição ${formatBRL(bsak.entryFeeReais)} · classificatória no seu estado`,
    images: [brand.images.hero],
  },
};

export default function HomePage() {
  return <HomeClient />;
}
