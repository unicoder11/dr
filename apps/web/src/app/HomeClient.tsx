"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { SupportLink } from "@/components/layout/SupportLink";
import { GlassPanel } from "@/components/ui/Glass";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { BsakAgenda } from "@/components/tournaments/BsakAgenda";
import { UfPicker } from "@/components/tournaments/UfPicker";
import { brand } from "@/lib/brand";
import {
  bsak,
  bsakFinalsPrizePool,
  bsakInscreverHref,
  bsakSignupHref,
  formatBRL,
  getBsakStageByUf,
  isSeasonOpen,
  isStageOpen,
  qualifierPrizeForUf,
} from "@/lib/bsak";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeClient({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [uf, setUf] = useState<string>("");
  const stage = useMemo(() => (uf ? getBsakStageByUf(uf) : undefined), [uf]);
  const prize = stage ? qualifierPrizeForUf(stage.uf) : undefined;

  const seasonOpen = isSeasonOpen();

  // A barra fixa só aparece depois do hero, que já tem o mesmo botão.
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const open = stage ? isStageOpen(stage) : seasonOpen;
  const ctaHref = stage ? bsakInscreverHref(stage.uf) : bsakSignupHref;
  const ctaLabel = open
    ? `Inscrever-me${stage ? ` em ${stage.uf}` : ""} · ${formatBRL(bsak.entryFeeReais)}`
    : `Lista de espera${stage ? ` · ${stage.uf}` : ""}`;

  return (
    <div className="relative min-h-[100svh] overflow-hidden">
      <ScrollProgress />

      <div className="fixed inset-0 -z-10">
        <Image
          src={brand.images.hero}
          alt=""
          fill
          priority
          className="scale-110 object-cover blur-md brightness-[0.25]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-racing/75" />
      </div>

      <div className="mx-auto max-w-[1280px] space-y-4 px-3 pb-28 pt-[5.5rem] md:px-6 md:pb-14 md:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, ease }}
        >
          <div className="relative overflow-hidden rounded-2xl border border-white/10">
            <div className="relative min-h-[calc(100svh-6.5rem)] md:min-h-[78vh]">
              <Image
                src={brand.images.hero}
                alt={`${brand.influencers.diogo305.name} — ${bsak.name} · Desafios Reais`}
                fill
                priority
                className="object-cover object-[center_22%] sm:object-[center_28%] md:object-center"
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-racing via-racing/55 to-racing/15" />
              <div className="absolute inset-0 bg-gradient-to-r from-racing/85 via-racing/30 to-transparent" />

              <div className="relative z-10 flex h-full min-h-[calc(100svh-6.5rem)] flex-col justify-end p-5 pb-6 md:min-h-[78vh] md:p-10 md:pb-12">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
                  BSAK {bsak.season} · kart amador
                </p>
                <h1 className="mt-3 max-w-md font-display text-4xl uppercase leading-none tracking-wide text-white md:text-5xl">
                  Corra no seu estado.
                  <span className="mt-1 block text-lime">
                    {seasonOpen ? "Dispute R$ 700 mil em prêmios." : "Saiba a próxima data antes."}
                  </span>
                </h1>
                <p className="mt-4 max-w-lg text-base font-medium leading-snug text-white/90 md:text-lg">
                  {seasonOpen
                    ? `Faça seu melhor tempo em 2 voltas, classifique e vá para a final em ${bsak.finals.stage}.`
                    : `As inscrições de ${bsak.season} estão encerradas. Entre na lista de espera e receba as datas e os locais da próxima temporada.`}
                </p>

                <div className="mt-6">
                  <UfPicker value={uf} onChange={setUf} />
                </div>
                <p className="mt-3 text-sm text-white/85">
                  {seasonOpen
                    ? `${formatBRL(bsak.entryFeeReais)} por etapa, com Pix ou cartão. Somente piloto amador. Peso mínimo de 60 kg.`
                    : "Sem custo."}
                </p>

                <div className="mt-5 flex items-center gap-3">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-lime/50">
                    <Image
                      src={brand.influencers.diogo305.photo}
                      alt={brand.influencers.diogo305.name}
                      fill
                      className="object-cover object-[center_18%]"
                      sizes="44px"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
                      {brand.influencers.diogo305.role}
                    </p>
                    <p className="truncate text-sm font-semibold text-white">
                      {brand.influencers.diogo305.name}
                      <span className="ml-1.5 font-normal text-silver">
                        {brand.influencers.diogo305.handle}
                      </span>
                    </p>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </motion.div>

        <motion.section
          id="como-funciona"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.65, ease }}
          className="scroll-mt-28"
        >
          <GlassPanel className="!rounded-2xl p-5 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
              Em 3 passos
            </p>
            <h2 className="mt-2 font-display text-3xl uppercase text-white md:text-4xl">
              Como funciona
            </h2>
            <ol className="mt-5 space-y-4 md:grid md:grid-cols-3 md:gap-4 md:space-y-0">
              {[
                {
                  n: "1",
                  t: "Escolha seu estado",
                  d: seasonOpen
                    ? "Veja as datas da sua classificatória."
                    : "Entre na lista de espera, sem custo.",
                },
                {
                  n: "2",
                  t: seasonOpen ? `Pague ${formatBRL(bsak.entryFeeReais)}` : "Receba as datas",
                  d: seasonOpen
                    ? "Com nome, CPF e telefone. Depois você escolhe o horário."
                    : "Avisamos quando a próxima temporada tiver data e local.",
                },
                {
                  n: "3",
                  t: seasonOpen ? "Corra e classifique" : "Garanta sua inscrição",
                  d: seasonOpen
                    ? `Os melhores vão à final em ${bsak.finals.stage}, de ${bsak.finals.datesLabel}.`
                    : "Inscreva-se na etapa do seu estado quando as vendas abrirem.",
                },
              ].map((step) => (
                <li
                  key={step.n}
                  className="rounded-2xl border border-white/10 bg-black/35 p-4"
                >
                  <p className="font-display text-3xl text-lime">{step.n}</p>
                  <p className="mt-2 font-display text-xl text-white">{step.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-silver">{step.d}</p>
                </li>
              ))}
            </ol>
          </GlassPanel>
        </motion.section>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.7, ease }}
        >
          <BsakAgenda
            preferredUf={uf || undefined}
            onUfChange={(next) => setUf(next === "ALL" ? "" : next)}
          />
        </motion.div>

        <section className="relative overflow-hidden rounded-2xl border border-white/10">
          <div className="relative min-h-[240px] md:min-h-[300px]">
            <Image
              src={brand.images.diogo305}
              alt={`${brand.influencers.diogo305.name} no grid Desafios Reais`}
              fill
              className="object-cover object-[center_20%] md:object-[center_30%]"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-racing via-racing/65 to-racing/15" />
            <div className="relative z-10 flex h-full min-h-[240px] flex-col justify-end p-5 md:min-h-[300px] md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
                {brand.influencers.diogo305.role}
              </p>
              <h2 className="mt-2 max-w-xl font-display text-3xl uppercase text-white md:text-4xl">
                {brand.influencers.diogo305.name}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-white/85 md:text-base">
                No grid com a galera, em um time attack de 2 voltas.
              </p>
            </div>
          </div>
        </section>

        <GlassPanel className="!rounded-2xl p-5 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
            {seasonOpen ? "Premiação" : `Premiação anunciada em ${bsak.season}`}
          </p>
          <h2 className="mt-2 font-display text-3xl uppercase text-white md:text-4xl">
            R$ 700 mil em prêmios
          </h2>
          <p className="mt-2 max-w-xl text-sm text-silver md:text-base">
            {formatBRL(bsakFinalsPrizePool)} na final em {bsak.finals.stage} e{" "}
            {formatBRL(bsak.qualifierPrizePool)} divididos entre as etapas estaduais.
            {seasonOpen ? "" : " Os valores da próxima temporada ainda serão definidos."}
          </p>

          {prize ? (
            <div className="mt-5 rounded-2xl border border-lime/30 bg-lime/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
                Premiação · {stage?.uf}
              </p>
              <p className="mt-1 font-display text-2xl text-white">
                Até {formatBRL(prize.places[0])} no 1º da etapa
              </p>
              <p className="mt-1 text-sm text-silver">
                Pool estadual {formatBRL(prize.total)}
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-white/10 bg-black/35 p-4">
              <p className="text-sm text-silver">
                Escolha seu estado na agenda para ver o prêmio da classificatória.
              </p>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {bsak.finalsPrizes.slice(0, 4).map((p) => (
              <div
                key={p.place}
                className="rounded-2xl border border-white/10 bg-black/35 px-3 py-3"
              >
                <p className="text-xs uppercase tracking-wide text-silver">
                  Final · {p.place}
                </p>
                <p className="mt-1 font-display text-xl text-lime">
                  {p.amount > 0 ? formatBRL(p.amount) : "—"}
                </p>
              </div>
            ))}
          </div>
        </GlassPanel>

        <section id="faq" className="scroll-mt-28">
          <GlassPanel className="!rounded-2xl p-5 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">FAQ</p>
            <h2 className="mt-2 font-display text-3xl uppercase text-white md:text-4xl">
              Perguntas frequentes
            </h2>
            <ul className="mt-5 space-y-4">
              {faqs.map((item) => (
                <li key={item.q} className="border-b border-white/10 pb-4 last:border-0 last:pb-0">
                  <p className="font-display text-xl text-white">{item.q}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-silver">{item.a}</p>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </section>

        <p className="px-1 pb-2 text-center text-xs text-silver/70">
          <Link href="/torneios/bsak" className="hover:text-lime">
            Página completa do BSAK
          </Link>
          {" · "}
          <Link href={brand.social.instagram} className="hover:text-lime" target="_blank">
            Instagram
          </Link>
          {" · "}
          <SupportLink />
        </p>
      </div>

      {pastHero ? (
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-racing/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <Link
          href={ctaHref}
          className="flex w-full items-center justify-center rounded-full bg-lime px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-racing"
        >
          {ctaLabel}
        </Link>
      </div>
      ) : null}
    </div>
  );
}
