import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { BsakAgenda } from "@/components/tournaments/BsakAgenda";
import { brand } from "@/lib/brand";
import { bsak, bsakStageHref, formatBRL } from "@/lib/bsak";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

const BSAK_FAQ = [
  {
    q: "O que está incluso?",
    a: `Taxa da etapa (${formatBRL(bsak.entryFeeReais)}), time attack de 2 voltas e grid digital com lembretes.`,
  },
  {
    q: "Quem pode correr?",
    a: "Amadores com peso corporal mínimo de 60 kg. Capacete e equipamento de segurança no dia da prova.",
  },
  {
    q: "Quando escolho o horário?",
    a: "Depois do pagamento. Você completa nome de guerra, dados e o horário da prova (09h–20h) no mesmo link.",
  },
  {
    q: "E a final?",
    a: `${bsak.finals.slots} classificados disputam Betim/MG em ${bsak.finals.datesLabel}, com R$ 700 mil garantidos.`,
  },
];

export const metadata: Metadata = pageMetadata({
  title: "BSAK — Série Brasileira de Kart Amador",
  description:
    "BSAK 700K garantido: classificatórias estaduais, finais em Betim/MG e inscrição por etapa.",
  path: "/torneios/bsak",
  image: bsak.banner,
});

const totalSlots = bsak.classificatorias.reduce((acc, row) => acc + row.slots, 0);

export default function BsakTournamentPage() {
  return (
    <GlassShell bg={bsak.banner}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsEvent",
          name: `${bsak.fullNamePt} ${bsak.season}`,
          description:
            "Campeonato brasileiro de kart amador com classificatórias estaduais e final em Betim/MG.",
          sport: "Karting",
          startDate: bsak.classificatorias[0]?.sessionDates[0],
          endDate: "2026-07-11",
          location: {
            "@type": "Place",
            name: bsak.finals.stage,
            address: { "@type": "PostalAddress", addressCountry: "BR" },
          },
          organizer: { "@type": "Organization", name: "DESAFIOS REAIS" },
        }}
      />
      <JsonLd data={faqJsonLd(BSAK_FAQ)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "BSAK", path: "/torneios/bsak" },
        ])}
      />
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
            {bsak.fullNamePt}. Inscrição {formatBRL(bsak.entryFeeReais)} por etapa · finais com{" "}
            {bsak.finals.slots} pilotos em {bsak.finals.stage}.
          </p>
          <div className="mt-5">
            <Button href="#agenda">Escolher estado e inscrever-se</Button>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Em prêmios" value="R$ 700 mil" hint="garantidos" />
        <Stat label="Inscrição" value={formatBRL(bsak.entryFeeReais)} hint="por etapa estadual" />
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

      <div className="mt-6">
        <BsakAgenda />
      </div>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
          Etapas por estado
        </p>
        <h2 className="mt-2 font-display text-3xl text-white">Páginas das classificatórias</h2>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {bsak.classificatorias.map((stage) => (
            <li key={stage.uf}>
              <Link
                href={bsakStageHref(stage.uf)}
                className="block rounded-xl border border-white/10 px-4 py-3 text-sm text-silver hover:border-lime hover:text-lime"
              >
                {stage.stage} · {stage.uf}
                <span className="mt-1 block text-xs text-silver/80">{stage.datesShort}</span>
              </Link>
            </li>
          ))}
        </ul>
      </GlassPanel>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">Como funciona</p>
        <h2 className="mt-2 font-display text-3xl text-white md:text-4xl">De seu estado à final</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver md:text-base">
          Corra nas classificatórias pelo Brasil, garanta uma das {totalSlots} vagas para a final e
          dispute o prêmio de {bsak.tagline.toLowerCase()}.
        </p>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            {
              n: "01",
              title: "Escolha sua etapa",
              body: "Filtre pelo seu estado, confira as datas e veja quantas vagas vão para a final.",
            },
            {
              n: "02",
              title: "Inscreva-se e pague",
              body: `Taxa fixa de ${formatBRL(bsak.entryFeeReais)} por etapa — Pix ou cartão em poucos minutos.`,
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

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">FAQ</p>
        <h2 className="mt-2 font-display text-3xl text-white">Antes de se inscrever</h2>
        <ul className="mt-5 space-y-4">
          {[
            {
              q: "O que está incluso?",
              a: `Taxa da etapa (${formatBRL(bsak.entryFeeReais)}), time attack de 2 voltas e grid digital com lembretes.`,
            },
            {
              q: "Quem pode correr?",
              a: "Amadores com peso corporal mínimo de 60 kg. Capacete e equipamento de segurança no dia da prova.",
            },
            {
              q: "Quando escolho o horário?",
              a: "Depois do pagamento. Você completa nome de guerra, dados e o horário da prova (09h–20h) no mesmo link.",
            },
            {
              q: "E a final?",
              a: `${bsak.finals.slots} classificados disputam Betim/MG em ${bsak.finals.datesLabel}, com R$ 700 mil garantidos.`,
            },
          ].map((item) => (
            <li key={item.q} className="border-b border-white/10 pb-4 last:border-0">
              <p className="font-display text-xl text-white">{item.q}</p>
              <p className="mt-1.5 text-sm text-silver">{item.a}</p>
            </li>
          ))}
        </ul>
      </GlassPanel>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:flex md:items-center md:justify-between md:gap-6 md:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
            Pronto para correr
          </p>
          <h2 className="mt-2 font-display text-3xl text-white">Escolha sua etapa agora</h2>
          <p className="mt-2 max-w-lg text-sm text-silver">
            Pague com nome, telefone e e-mail. Depois complete o turno e acompanhe em Minhas
            inscrições.
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 md:mt-0 md:shrink-0">
          <Button href="#agenda">Ver etapas</Button>
          <Button href="/#faq" variant="ghost">
            FAQ rápido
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
