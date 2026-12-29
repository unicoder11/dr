import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/lib/brand";
import { bsak, formatBRL } from "@/lib/bsak";
import { faqJsonLd, pageMetadata } from "@/lib/seo";

const HOME_FAQ = [
  {
    q: "O que está incluso na inscrição?",
    a: "Taxa da classificatória, time attack de 2 voltas no kartódromo da etapa e vaga no grid digital com acompanhamento.",
  },
  {
    q: "Quem pode correr?",
    a: "Pilotos amadores com peso corporal mínimo de 60 kg. Capacete e equipamento de segurança são obrigatórios no dia.",
  },
  {
    q: "Como funciona o horário?",
    a: "Você paga agora e escolhe o horário da prova (09h–20h) depois. Pode completar nome de guerra e dados no mesmo link.",
  },
  {
    q: "E se eu não classificar?",
    a: "Você ainda corre sua etapa estadual, disputa a premiação local e fica com a experiência — a final em Betim é para os classificados.",
  },
];

export const metadata: Metadata = {
  ...pageMetadata({
    title: `BSAK · ${formatBRL(bsak.entryFeeReais)} · R$ 700 mil garantidos`,
    description:
      "Campeonato brasileiro de kart amador. Time attack de 2 voltas, classificatória no seu estado e final em Betim/MG. Inscrição R$ 350.",
    path: "/",
    image: brand.images.hero,
  }),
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
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqJsonLd(HOME_FAQ)} />
      <HomeClient />
    </>
  );
}
