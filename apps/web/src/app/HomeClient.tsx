"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { BsakAgenda } from "@/components/tournaments/BsakAgenda";
import { brand } from "@/lib/brand";
import {
  bsak,
  bsakInscreverHref,
  formatBRL,
  getBsakStageByUf,
  qualifierPrizeForUf,
} from "@/lib/bsak";

const ease = [0.22, 1, 0.36, 1] as const;

const FAQ = [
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

export function HomeClient() {
  const [uf, setUf] = useState<string>("");
  const stage = useMemo(() => (uf ? getBsakStageByUf(uf) : undefined), [uf]);
  const prize = stage ? qualifierPrizeForUf(stage.uf) : undefined;

  const ctaHref = stage ? bsakInscreverHref(stage.uf) : "#agenda";
  const ctaLabel = stage
    ? `Inscrever-me em ${stage.uf} · ${formatBRL(bsak.entryFeeReais)}`
    : `Inscrever-se · ${formatBRL(bsak.entryFeeReais)}`;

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
            <div className="relative min-h-[78svh] md:min-h-[78vh]">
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

              <div className="relative z-10 flex h-full min-h-[78svh] flex-col justify-end p-5 pb-8 md:min-h-[78vh] md:p-10 md:pb-12">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
                  BSAK by Desafios Reais · {bsak.season}
                </p>
                <h1 className="mt-3 max-w-3xl font-display text-[2.75rem] uppercase leading-[0.9] tracking-wide text-white sm:text-5xl md:text-7xl">
                  {bsak.name}
                  <span className="mt-1 block text-lime">Amador. De verdade.</span>
                </h1>
                <p className="mt-4 max-w-lg text-base font-medium leading-snug text-white/90 md:text-lg">
                  Time attack de 2 voltas. Classifique no seu estado. Dispute{" "}
                  <span className="text-lime">R$ 700 mil</span> na final em{" "}
                  {bsak.finals.stage}.
                </p>

                <p className="mt-5 text-sm font-semibold text-white/85">
                  {formatBRL(bsak.entryFeeReais)}
                  <span className="mx-2 text-white/35">·</span>
                  {bsak.formatLabel}
                  <span className="mx-2 text-white/35">·</span>
                  Final · {bsak.finals.slots} pilotos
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

                <div className="mt-7 hidden flex-wrap gap-3 md:flex">
                  <Button href={ctaHref}>{ctaLabel}</Button>
                  <Button href="#como-funciona" variant="ghost">
                    Como funciona
                  </Button>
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
                  t: "Onde você larga?",
                  d: "Escolha a classificatória do seu estado.",
                },
                {
                  n: "2",
                  t: `Pague ${formatBRL(bsak.entryFeeReais)}`,
                  d: "Só nome, telefone e e-mail. O resto depois.",
                },
                {
                  n: "3",
                  t: "Vá à final",
                  d: `Classificados em ${bsak.finals.stage} · ${bsak.finals.datesLabel}.`,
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
                No grid com a galera. Time attack de 2 voltas e a chance de largar na final com{" "}
                {bsak.finals.slots} pilotos.
              </p>
            </div>
          </div>
        </section>

        <GlassPanel className="!rounded-2xl p-5 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
            Premiação
          </p>
          <h2 className="mt-2 font-display text-3xl uppercase text-white md:text-4xl">
            R$ 700 mil garantidos
          </h2>
          <p className="mt-2 max-w-xl text-sm text-silver md:text-base">
            Tem prêmio na sua etapa estadual e na grande final em {bsak.finals.stage}.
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
              Antes de pagar
            </h2>
            <ul className="mt-5 space-y-4">
              {FAQ.map((item) => (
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
            Regulamento e página completa
          </Link>
          {" · "}
          <Link href={brand.social.instagram} className="hover:text-lime" target="_blank">
            Instagram
          </Link>
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-racing/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <a
          href={ctaHref}
          className="flex w-full items-center justify-center rounded-full bg-lime px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-racing"
        >
          {ctaLabel}
        </a>
      </div>
    </div>
  );
}
