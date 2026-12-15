"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { BsakAgenda } from "@/components/tournaments/BsakAgenda";
import { brand } from "@/lib/brand";
import { bsak, formatBRL } from "@/lib/bsak";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeClient() {
  return (
    <div className="relative min-h-[100svh] overflow-hidden">
      <ScrollProgress />

      <div className="fixed inset-0 -z-10">
        <Image
          src={bsak.banner}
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
          <GlassPanel className="relative overflow-hidden !rounded-2xl">
            <div className="relative min-h-[78svh] md:min-h-[78vh]">
              <Image
                src={bsak.banner}
                alt={`${bsak.name} — ${bsak.tagline}`}
                fill
                priority
                className="object-cover object-[center_30%] md:object-center"
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-racing via-racing/70 to-racing/30" />
              <div className="absolute inset-0 bg-gradient-to-r from-racing/90 via-racing/40 to-transparent" />

              <div className="relative z-10 flex h-full min-h-[78svh] flex-col justify-end p-5 pb-8 md:min-h-[78vh] md:p-10 md:pb-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-lime">
                  Campeonato nacional · {bsak.season}
                </p>
                <h1 className="mt-3 max-w-3xl font-display text-[2.6rem] uppercase leading-[0.9] tracking-wide text-white sm:text-5xl md:text-7xl">
                  {bsak.name}
                  <span className="mt-1 block text-lime">{bsak.guaranteed}</span>
                </h1>
                <p className="mt-4 max-w-lg text-[15px] font-medium leading-snug text-white/90 md:text-lg">
                  Campeonato brasileiro de kart amador. Classifique no seu estado e dispute a
                  final em {bsak.finals.stage}. Inscrição{" "}
                  <span className="text-lime">{formatBRL(bsak.entryFeeReais)}</span>.
                </p>

                <div className="mt-6 grid grid-cols-3 gap-2 max-w-md">
                  <HeroStat label="Inscrição" value={formatBRL(bsak.entryFeeReais)} />
                  <HeroStat label="Etapas" value={String(bsak.classificatorias.length)} />
                  <HeroStat label="Final" value={bsak.finals.stage.split("/")[0].trim()} />
                </div>

                <div className="mt-7 hidden flex-wrap gap-3 md:flex">
                  <Button href="#agenda">Inscrever-se · {formatBRL(bsak.entryFeeReais)}</Button>
                  <Button href="#como-funciona" variant="ghost">
                    Como funciona
                  </Button>
                </div>
              </div>
            </div>
          </GlassPanel>
        </motion.div>

        <motion.section
          id="como-funciona"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.65, ease }}
          className="scroll-mt-28"
        >
          <GlassPanel className="!rounded-2xl p-5 md:p-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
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
                  d: "Inscreva-se na classificatória da sua UF.",
                },
                {
                  n: "2",
                  t: "Pague R$ 350",
                  d: "Só nome, telefone e e-mail. O resto você completa depois.",
                },
                {
                  n: "3",
                  t: "Vá à final",
                  d: `Classificados disputam Betim/MG · ${bsak.finals.datesLabel}.`,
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
          transition={{ delay: 0.15, duration: 0.7, ease }}
        >
          <BsakAgenda />
        </motion.div>

        <GlassPanel className="!rounded-2xl p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            Premiação
          </p>
          <h2 className="mt-2 font-display text-3xl uppercase text-white md:text-4xl">
            R$ 700 mil garantidos
          </h2>
          <p className="mt-2 max-w-xl text-sm text-silver md:text-base">
            Premiação nas classificatórias estaduais e na grande final em {bsak.finals.stage} (
            {bsak.finals.datesLabel}).
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {bsak.finalsPrizes.slice(0, 4).map((p) => (
              <div
                key={p.place}
                className="rounded-2xl border border-white/10 bg-black/35 px-3 py-3"
              >
                <p className="text-[10px] uppercase tracking-wide text-silver">{p.place}</p>
                <p className="mt-1 font-display text-xl text-lime">
                  {p.amount > 0 ? formatBRL(p.amount) : "—"}
                </p>
              </div>
            ))}
          </div>
        </GlassPanel>

        <p className="px-1 pb-2 text-center text-xs text-silver/70">
          <Link href="/torneios/bsak" className="hover:text-lime">
            Página completa do {bsak.name}
          </Link>
          {" · "}
          <Link href={brand.social.instagram} className="hover:text-lime" target="_blank">
            Instagram
          </Link>
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-racing/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <a
          href="#agenda"
          className="flex w-full items-center justify-center rounded-full bg-lime px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-racing"
        >
          Inscrever-se · {formatBRL(bsak.entryFeeReais)}
        </a>
      </div>
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/45 px-2.5 py-2.5 backdrop-blur-md sm:px-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-silver">{label}</p>
      <p className="mt-0.5 font-display text-lg leading-none text-white sm:text-xl">{value}</p>
    </div>
  );
}
