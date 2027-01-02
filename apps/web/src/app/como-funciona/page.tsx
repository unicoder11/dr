import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { PageHero } from "@/components/brand/PageHero";
import { brand } from "@/lib/brand";
import { bsak, bsakSignupHref, formatBRL } from "@/lib/bsak";

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Como funciona",
  description:
    "Escolha o estado, inscreva-se com nome, CPF e telefone, pague e escolha o horário da prova BSAK.",
  path: "/como-funciona",
});

const steps = [
  {
    n: "01",
    title: "Escolha seu estado",
    body: "Veja as datas da classificatória e toque em inscrever-se.",
  },
  {
    n: "02",
    title: "Nome, CPF e telefone",
    body: "O cadastro pede só esses três dados. Sem senha e sem e-mail. Piloto federado não pode se inscrever.",
  },
  {
    n: "03",
    title: `Pague ${formatBRL(bsak.entryFeeReais)}`,
    body: "Pix ou cartão no Mercado Pago. A vaga fica reservada enquanto o pagamento confirma.",
  },
  {
    n: "04",
    title: "Escolha o horário",
    body: "Depois de pagar, marque o dia e o turno da prova, das 09h às 20h.",
  },
  {
    n: "05",
    title: "Corra e classifique",
    body: `Time attack de 2 voltas. Os melhores de cada estado vão à final em ${bsak.finals.stage}.`,
  },
];

export default function ComoFuncionaPage() {
  return (
    <GlassShell bg={brand.images.challenge}>
      <PageHero
        image={brand.images.challenge}
        eyebrow="BSAK"
        title="Como funciona"
        subtitle="Somente piloto amador. Da inscrição no celular até a volta cronometrada."
        priority
      />
      <GlassPanel className="mt-4 overflow-hidden p-6 md:p-10">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <ol className="space-y-8">
            {steps.map((s) => (
              <li key={s.n} className="border-l-2 border-lime/40 pl-5">
                <p className="font-display text-2xl tracking-wide text-lime">{s.n}</p>
                <h2 className="mt-1 font-display text-3xl tracking-wide text-white">{s.title}</h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-silver">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
            <Image
              src={brand.images.winners}
              alt="Piloto no kart"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 40vw"
            />
          </div>
        </div>
        <div className="mt-12 flex flex-wrap gap-3">
          <Button href={bsakSignupHref}>Inscrever-se</Button>
          <Button href="/torneios/bsak" variant="ghost">
            Ver etapas
          </Button>
        </div>
      </GlassPanel>
    </GlassShell>
  );
}
