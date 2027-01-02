import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/lib/brand";
import { bsak, formatBRL, isSeasonOpen } from "@/lib/bsak";
import { bsakFaqs } from "@/lib/bsak-seo";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

// Inscrições abrem e fecham pela data; a página não pode ficar presa ao build.
export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const open = isSeasonOpen();
  return pageMetadata({
    title: open
      ? `BSAK · ${formatBRL(bsak.entryFeeReais)} · R$ 700 mil em prêmios`
      : "BSAK · campeonato brasileiro de kart amador",
    description: open
      ? `Campeonato brasileiro de kart amador. Somente piloto amador; federado não pode se inscrever. Classificatória no seu estado e final em ${bsak.finals.stage}. Inscrição ${formatBRL(bsak.entryFeeReais)}.`
      : "Campeonato brasileiro de kart amador. Entre na lista de espera e receba as datas da próxima temporada no seu estado.",
    path: "/",
    image: brand.images.hero,
  });
}

export default function HomePage() {
  const faqs = bsakFaqs(isSeasonOpen());
  return (
    <>
      <JsonLd data={faqJsonLd(faqs)} />
      <HomeClient faqs={faqs} />
    </>
  );
}
