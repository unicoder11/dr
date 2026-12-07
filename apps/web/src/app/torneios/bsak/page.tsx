import Image from "next/image";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { brand } from "@/lib/brand";
import { bsak, formatBRL, groupClassificatoriasByMonth } from "@/lib/bsak";

export const metadata: Metadata = {
  title: "BSAK — Série Brasileira de Kart Amador",
  description:
    "BSAK 700K garantido: classificatórias estaduais, finais em Betim/MG e R$ 700 mil em prêmios.",
};

const totalSlots = bsak.classificatorias.reduce((acc, row) => acc + row.slots, 0);
const scheduleGroups = groupClassificatoriasByMonth();

export default function BsakTournamentPage() {
  return (
    <GlassShell bg={bsak.banner}>
      <section className="relative overflow-hidden rounded-2xl border border-white/10">
        <div className="relative aspect-[3/1] min-h-[220px] w-full md:min-h-[280px]">
          <Image
            src={bsak.banner}
            alt="BSAK — Brazilian Series of Amateur Karting"
            fill
            priority
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-racing/80 via-racing/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-racing/70 via-transparent to-racing/20" />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-8 lg:p-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-lime">
            Torneio oficial · DR × BSAK
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl uppercase leading-[0.95] tracking-wide text-white md:text-6xl lg:text-7xl">
            {bsak.name}
            <span className="block text-lime">{bsak.guaranteed}</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-silver md:text-base">
            {bsak.fullNamePt}. Inscrição {formatBRL(bsak.entryFeeReais)} · finais com{" "}
            {bsak.finals.slots} pilotos em {bsak.finals.stage}.
          </p>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Em prêmios" value="R$ 700 mil" hint="garantidos" />
        <Stat label="Inscrição" value={formatBRL(bsak.entryFeeReais)} hint="por piloto" />
        <Stat
          label="Classificatórias"
          value={String(bsak.classificatorias.length)}
          hint="etapas estaduais · FEV a JUN"
        />
        <Stat
          label="Vagas nas finais"
          value={String(bsak.finals.slots)}
          hint={`${bsak.finals.datesLabel} · ${bsak.finals.stage}`}
        />
      </div>

      <GlassPanel className="mt-6 overflow-hidden !rounded-2xl border-lime/25">
        <div className="border-b border-lime/20 bg-lime/10 px-5 py-6 md:px-8 md:py-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                Agenda · destaque
              </p>
              <h2 className="mt-2 font-display text-3xl uppercase tracking-wide text-white md:text-5xl">
                Classificatórias
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver md:text-base">
                Calendário atualizado das etapas estaduais. Cada estado classifica pilotos para a
                grande final em {bsak.finals.stage}.
              </p>
            </div>
            <div className="rounded-2xl border border-lime/40 bg-racing/60 px-4 py-3 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                Total de vagas
              </p>
              <p className="font-display text-4xl text-white">{totalSlots}</p>
              <p className="text-xs text-silver">para a final</p>
            </div>
          </div>
        </div>

        <div className="space-y-8 px-4 py-6 sm:px-5 md:px-8 md:py-8">
          {scheduleGroups.map((group) => (
            <section key={group.month} aria-labelledby={`month-${group.month}`}>
              <div className="mb-3 flex items-center gap-3">
                <span className="inline-flex min-w-[3.5rem] items-center justify-center rounded-full bg-lime px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-racing">
                  {group.month}
                </span>
                <h3
                  id={`month-${group.month}`}
                  className="font-display text-xl uppercase tracking-wide text-white md:text-2xl"
                >
                  {group.monthLabel}
                </h3>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <ul className="grid gap-3 md:grid-cols-2">
                {group.rows.map((row) => (
                  <li
                    key={row.stage}
                    className="rounded-2xl border border-white/10 bg-black/35 p-4 transition hover:border-lime/40 md:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
                          {row.uf}
                        </p>
                        <h4 className="mt-1 font-display text-2xl uppercase tracking-wide text-white">
                          {row.stage}
                        </h4>
                      </div>
                      <span className="shrink-0 rounded-full border border-lime/35 bg-lime/15 px-3 py-1 text-xs font-semibold text-lime">
                        {row.slots} {row.slots === 1 ? "vaga" : "vagas"}
                      </span>
                    </div>
                    <p className="mt-4 font-display text-xl leading-tight text-white sm:text-2xl">
                      {row.dates}
                    </p>
                    <p className="mt-1 text-xs text-silver">Janela da etapa · {row.datesShort}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section
            aria-labelledby="finais-bsak"
            className="rounded-2xl border border-lime/50 bg-gradient-to-br from-lime/20 via-black/40 to-black/20 p-5 md:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                  Grande final
                </p>
                <h3
                  id="finais-bsak"
                  className="mt-2 font-display text-3xl uppercase tracking-wide text-white md:text-4xl"
                >
                  {bsak.finals.stage}
                </h3>
                <p className="mt-3 font-display text-2xl text-lime md:text-3xl">
                  {bsak.finals.dates}
                </p>
                <p className="mt-1 text-sm text-silver">{bsak.finals.datesLabel}</p>
              </div>
              <div className="rounded-2xl border border-lime/40 bg-racing/50 px-4 py-3 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-silver">
                  Finalistas
                </p>
                <p className="font-display text-4xl text-white">{bsak.finals.slots}</p>
              </div>
            </div>
          </section>
        </div>
      </GlassPanel>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">Como funciona</p>
        <h2 className="mt-2 font-display text-3xl text-white md:text-4xl">Do estado à final</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver md:text-base">
          Corra nas classificatórias pelo Brasil, garanta uma das {totalSlots} vagas para a final e
          dispute o poço de {bsak.tagline.toLowerCase()}.
        </p>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              n: "01",
              title: "Classifique no seu estado",
              body: "Cada etapa classifica um número definido de pilotos conforme a grade local.",
            },
            {
              n: "02",
              title: "Leve o prêmio da etapa",
              body: "Há premiação de classificação por estado — top colocados nas etapas oficiais.",
            },
            {
              n: "03",
              title: "Dispute a final em Betim",
              body: `${bsak.finals.dates} em ${bsak.finals.stage}, com ${bsak.finals.slots} pilotos na decisão.`,
            },
          ].map((s) => (
            <li key={s.n} className="border-l-2 border-lime/40 pl-4">
              <p className="font-display text-2xl text-lime">{s.n}</p>
              <h3 className="mt-1 font-display text-2xl text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver">{s.body}</p>
            </li>
          ))}
        </ol>
      </GlassPanel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <GlassPanel className="!rounded-2xl p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            Premiação
          </p>
          <h2 className="mt-2 font-display text-3xl text-white">Finais</h2>
          <p className="mt-2 text-sm text-silver">Prêmio individual na decisão de Betim/MG.</p>
          <ul className="mt-6 space-y-2">
            {bsak.finalsPrizes.map((p) => (
              <li
                key={p.place}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0"
              >
                <span className="text-sm text-silver">{p.place}</span>
                <span className={`font-medium ${p.amount > 0 ? "text-white" : "text-silver"}`}>
                  {p.amount > 0 ? formatBRL(p.amount) : "—"}
                </span>
              </li>
            ))}
          </ul>
        </GlassPanel>

        <GlassPanel className="!rounded-2xl p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            Premiação
          </p>
          <h2 className="mt-2 font-display text-3xl text-white">Classificatórias</h2>
          <p className="mt-2 text-sm text-silver">
            Poço estadual · total {formatBRL(bsak.qualifierPrizePool)} · conforme grade da etapa.
          </p>
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-silver">
                <tr>
                  <th className="pb-2 font-medium">UF</th>
                  <th className="pb-2 font-medium">Total</th>
                  <th className="pb-2 font-medium">1º</th>
                  <th className="pb-2 font-medium">2º</th>
                  <th className="pb-2 font-medium">3º</th>
                </tr>
              </thead>
              <tbody>
                {bsak.qualifierPrizes.map((q) => (
                  <tr key={q.stage} className="border-t border-white/10">
                    <td className="py-2.5 font-semibold text-lime">{q.stage}</td>
                    <td className="py-2.5 text-white">{formatBRL(q.total)}</td>
                    <td className="py-2.5 text-silver">
                      {q.places[0] != null ? formatBRL(q.places[0]) : "—"}
                    </td>
                    <td className="py-2.5 text-silver">
                      {q.places[1] != null ? formatBRL(q.places[1]) : "—"}
                    </td>
                    <td className="py-2.5 text-silver">
                      {q.places[2] != null ? formatBRL(q.places[2]) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      </div>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:flex md:items-center md:justify-between md:gap-6 md:p-8">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            Desafios Reais
          </p>
          <h2 className="mt-2 font-display text-3xl text-white">Quer entrar na grade?</h2>
          <p className="mt-2 max-w-lg text-sm text-silver">
            Crie sua conta DR, acompanhe as etapas e prepare-se para disputar a série amadora com
            prêmio garantido.
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 md:mt-0 md:shrink-0">
          <Button href="/cadastro">Criar conta</Button>
          <Button href="/desafios" variant="ghost">
            Ver desafios
          </Button>
        </div>
      </GlassPanel>

      <p className="mt-4 px-1 text-xs text-silver/70">
        Valores e calendário conforme grade BSAK 700K atualizada. Imagem de campanha © BSAK /
        Desafios Reais.
        {brand.social.instagram ? " " : ""}
      </p>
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
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md md:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">{label}</p>
      <p className="mt-2 font-display text-3xl text-white md:text-4xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-silver">{hint}</p> : null}
    </div>
  );
}
