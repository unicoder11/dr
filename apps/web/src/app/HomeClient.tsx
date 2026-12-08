"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { BsakAgenda } from "@/components/tournaments/BsakAgenda";
import { brand } from "@/lib/brand";
import { bsak, formatBRL } from "@/lib/bsak";

const ease = [0.22, 1, 0.36, 1] as const;

export function HomeClient() {
  const { user } = useAuth();
  const createHref = user ? "/app/desafios/novo" : "/cadastro";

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
        <div className="animate-glow-breathe absolute -left-20 top-1/4 hidden h-80 w-80 rounded-full bg-lime/20 md:block" />
      </div>

      <div className="mx-auto max-w-[1280px] space-y-4 px-3 pb-24 pt-[5.5rem] md:px-6 md:pb-14 md:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, ease }}
        >
          <GlassPanel className="relative overflow-hidden !rounded-2xl">
            <div className="relative min-h-[72vh] md:min-h-[78vh]">
              <Image
                src={bsak.banner}
                alt={`${bsak.name} — ${bsak.tagline}`}
                fill
                priority
                className="object-cover object-center"
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-racing via-racing/80 to-racing/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-racing via-transparent to-racing/35" />

              <div className="relative z-10 flex h-full min-h-[72vh] flex-col justify-end p-5 pb-7 md:min-h-[78vh] md:p-10 md:pb-12 lg:p-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-lime sm:text-[11px]">
                  Campeonato amador · {bsak.name}
                </p>
                <h1 className="mt-3 max-w-3xl font-display text-[2.8rem] uppercase leading-[0.92] tracking-wide text-white sm:text-5xl md:text-7xl lg:text-8xl">
                  {bsak.name}
                  <span className="mt-1 block text-lime">{bsak.guaranteed}</span>
                </h1>
                <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-silver md:text-base">
                  {bsak.fullNamePt}. Classificatórias estaduais, final em {bsak.finals.stage}.
                  Inscrição {formatBRL(bsak.entryFeeReais)} por etapa.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button href="#agenda">Ver etapas e inscrever-se</Button>
                  <Button href="/torneios/bsak" variant="ghost">
                    Como funciona
                  </Button>
                </div>
                <div className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
                  <HeroStat label="Inscrição" value={formatBRL(bsak.entryFeeReais)} />
                  <HeroStat label="Etapas" value={String(bsak.classificatorias.length)} />
                  <HeroStat label="Final" value={`${bsak.finals.slots} vagas`} hint={bsak.finals.stage} />
                </div>
              </div>
            </div>
          </GlassPanel>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.7, ease }}
        >
          <BsakAgenda />
        </motion.div>

        <GlassPanel className="!rounded-2xl p-5 md:flex md:items-center md:justify-between md:gap-6 md:p-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
              Também na Desafios Reais
            </p>
            <h2 className="mt-2 font-display text-3xl text-white">Desafios e arena</h2>
            <p className="mt-2 max-w-lg text-sm text-silver">
              Além do {bsak.name}, você pode criar confrontos, reservar baterias e acompanhar rankings.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 md:mt-0 md:shrink-0">
            <Button href="/desafios" variant="ghost">
              Ver desafios
            </Button>
            <Button href={createHref} variant="ghost">
              Criar desafio
            </Button>
            <Button href="/arenas" variant="ghost">
              Arenas
            </Button>
          </div>
        </GlassPanel>

        <p className="px-1 text-center text-xs text-silver/70">
          <Link href="/torneios/bsak" className="hover:text-lime">
            Página completa do {bsak.name}
          </Link>
          {" · "}
          <Link href={brand.social.instagram} className="hover:text-lime" target="_blank">
            Instagram
          </Link>
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-racing/90 px-3 py-3 backdrop-blur-md md:hidden">
        <a
          href="#agenda"
          className="flex w-full items-center justify-center rounded-full bg-lime px-4 py-3 text-sm font-semibold uppercase tracking-wide text-racing"
        >
          Inscrever-se · R$ {bsak.entryFeeReais}
        </a>
      </div>
    </div>
  );
}

function HeroStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 backdrop-blur-md">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">{label}</p>
      <p className="mt-1 font-display text-2xl text-white">{value}</p>
      {hint ? <p className="text-xs text-silver">{hint}</p> : null}
    </div>
  );
}
