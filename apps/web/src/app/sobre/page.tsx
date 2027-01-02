import Image from "next/image";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { PageHero } from "@/components/brand/PageHero";
import { brand } from "@/lib/brand";
import { bsak } from "@/lib/bsak";

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Sobre a DESAFIOS REAIS",
  description:
    "DESAFIOS REAIS organiza o BSAK, o campeonato brasileiro de kart amador.",
  path: "/sobre",
});

export default function SobrePage() {
  return (
    <GlassShell bg={brand.images.lounge}>
      <PageHero
        image={brand.images.lounge}
        eyebrow="A MARCA"
        title="Sobre"
        subtitle="O campeonato de kart amador com etapa no seu estado e final nacional."
        priority
      />
      <GlassPanel className="mt-4 overflow-hidden p-6 md:p-10">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-display text-4xl tracking-wide text-white md:text-5xl">
              BSAK · kart amador
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-silver md:text-base">
              O {bsak.fullNamePt} coloca o piloto amador numa classificatória de
              time attack de 2 voltas. Somente amador: piloto federado não pode
              se inscrever. Os melhores de cada estado avançam para a
              final em {bsak.finals.stage}.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-silver md:text-base">
              A inscrição pede só nome, CPF e telefone. Depois do pagamento, você
              escolhe o horário da prova.
            </p>
          </div>
          <div className="relative aspect-[16/11] overflow-hidden rounded-2xl">
            <Image
              src={brand.images.sunset}
              alt="Kartódromo ao pôr do sol"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </GlassPanel>
    </GlassShell>
  );
}
