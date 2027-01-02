import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import {
  bsak,
  bsakInscreverHref,
  bsakStageHref,
  formatBRL,
  getBsakStageByUf,
  isStageOpen,
  qualifierPrizeForUf,
  venueLabel,
} from "@/lib/bsak";
import {
  bsakStageAnswer,
  bsakStageFaqs,
  bsakStageJsonLd,
  neighboringStages,
} from "@/lib/bsak-seo";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = { params: Promise<{ uf: string }> };

export async function generateStaticParams() {
  return bsak.classificatorias.map((row) => ({ uf: row.uf }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uf } = await params;
  const stage = getBsakStageByUf(uf);
  if (!stage) return { title: "Etapa BSAK", robots: { index: false, follow: false } };
  return pageMetadata({
    title: `BSAK ${stage.uf} — kart amador em ${stage.stage}`,
    description: bsakStageAnswer(stage),
    path: bsakStageHref(stage.uf),
    image: bsak.banner,
  });
}

export default async function BsakStagePage({ params }: Props) {
  const { uf } = await params;
  const stage = getBsakStageByUf(uf);
  if (!stage) notFound();
  if (uf !== stage.uf) permanentRedirect(bsakStageHref(stage.uf));

  const prize = qualifierPrizeForUf(stage.uf);
  const faqs = bsakStageFaqs(stage);
  const neighbors = neighboringStages(stage.uf);
  const answer = bsakStageAnswer(stage);
  const open = isStageOpen(stage);
  const ctaLabel = open
    ? `Inscrever-se · ${formatBRL(bsak.entryFeeReais)}`
    : "Entrar na lista de espera";

  return (
    <GlassShell bg={bsak.banner}>
      <JsonLd data={bsakStageJsonLd(stage)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "BSAK", path: "/torneios/bsak" },
          { name: stage.stage, path: bsakStageHref(stage.uf) },
        ])}
      />

      <section className="relative overflow-hidden rounded-2xl border border-white/10">
        <div className="relative min-h-[240px] w-full md:min-h-[300px]">
          <Image
            src={bsak.banner}
            alt={`BSAK ${stage.stage}`}
            fill
            priority
            className="object-cover object-[30%_center]"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-racing via-racing/75 to-racing/20" />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-lime">
            Classificatória {bsak.season} · {stage.uf}
          </p>
          <h1 className="mt-2 font-display text-4xl uppercase tracking-wide text-white md:text-6xl">
            {stage.stage}
          </h1>
          <p className="mt-3 font-display text-2xl text-lime md:text-3xl">{stage.dates}</p>
          <p className="mt-1 text-sm text-silver">
            {open ? venueLabel(stage.uf) : `Temporada ${bsak.season} · inscrições encerradas`}
          </p>
          <div className="mt-5 hidden md:block">
            <Button href={bsakInscreverHref(stage.uf)}>{ctaLabel}</Button>
          </div>
        </div>
      </section>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
          {open ? "Resumo da etapa" : "Próxima temporada"}
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-silver md:text-base">{answer}</p>
      </GlassPanel>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Inscrição" value={formatBRL(bsak.entryFeeReais)} hint={open ? "taxa da etapa" : `em ${bsak.season}`} />
        <Stat label="Vagas p/ final" value={String(stage.slots)} hint={open ? "classificados" : `em ${bsak.season}`} />
        <Stat
          label="Premiação etapa"
          value={prize ? formatBRL(prize.total) : "—"}
          hint={open ? "total do estado" : `em ${bsak.season}`}
        />
      </div>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
          {open ? "Inscrição nesta etapa" : stage.stage}
        </p>
        <h2 className="mt-2 font-display text-3xl text-white">
          {open ? "Garanta sua vaga" : "Entre na lista de espera"}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver">
          {open
            ? `Pague ${formatBRL(bsak.entryFeeReais)} com Pix ou cartão e escolha seu horário em seguida, entre 09h e 20h. Somente piloto amador: federado não pode se inscrever. Peso mínimo de 60 kg, com capacete e equipamento de segurança. Os melhores vão à final em ${bsak.finals.stage}.`
            : "Deixe seu contato e avisamos quando a próxima temporada tiver data e local. Sem custo."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={bsakInscreverHref(stage.uf)}>
            {ctaLabel}
          </Button>
          <Button href="/torneios/bsak#agenda" variant="ghost">
            Ver outras etapas
          </Button>
        </div>
      </GlassPanel>

      {prize ? (
        <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            {open ? "Premiação da etapa" : `Premiação anunciada em ${bsak.season}`}
          </p>
          <h2 className="mt-2 font-display text-3xl text-white">{stage.uf}</h2>
          <ul className="mt-6 space-y-2">
            {prize.places.map((amount, idx) => (
              <li
                key={`${stage.uf}-${idx}`}
                className="flex items-center justify-between border-b border-white/5 pb-2 last:border-0"
              >
                <span className="text-sm text-silver">{idx + 1}º</span>
                <span className="font-medium text-white">{formatBRL(amount)}</span>
              </li>
            ))}
          </ul>
        </GlassPanel>
      ) : null}

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">FAQ</p>
        <h2 className="mt-2 font-display text-3xl text-white">Etapa {stage.stage}</h2>
        <ul className="mt-5 space-y-4">
          {faqs.map((item) => (
            <li key={item.q} className="border-b border-white/10 pb-4 last:border-0">
              <p className="font-display text-xl text-white">{item.q}</p>
              <p className="mt-1.5 text-sm text-silver">{item.a}</p>
            </li>
          ))}
        </ul>
      </GlassPanel>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
          Outras etapas
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {neighbors.prev ? (
            <Button href={bsakStageHref(neighbors.prev.uf)} variant="ghost">
              ← {neighbors.prev.stage}
            </Button>
          ) : null}
          {neighbors.next ? (
            <Button href={bsakStageHref(neighbors.next.uf)} variant="ghost">
              {neighbors.next.stage} →
            </Button>
          ) : null}
          <Button href="/torneios/bsak" variant="ghost">
            Calendário BSAK
          </Button>
        </div>
      </GlassPanel>

      <p className="mt-4 text-sm text-silver">
        <Link href="/torneios/bsak" className="hover:text-lime">
          ← Voltar ao BSAK
        </Link>
      </p>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-racing/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <Button href={bsakInscreverHref(stage.uf)} className="w-full">
          {ctaLabel}
        </Button>
      </div>
    </GlassShell>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">{label}</p>
      <p className="mt-2 font-display text-3xl text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-silver">{hint}</p> : null}
    </div>
  );
}
