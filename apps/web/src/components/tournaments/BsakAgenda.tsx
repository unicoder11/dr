"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  bsak,
  bsakInscreverHref,
  bsakStageHref,
  bsakUfs,
  getBsakStageByUf,
  groupClassificatoriasByMonth,
  type BsakStage,
} from "@/lib/bsak";

export function BsakAgenda({
  compact = false,
  initialUf = "ALL",
  showFinals = true,
  id = "agenda",
}: {
  compact?: boolean;
  initialUf?: string;
  showFinals?: boolean;
  id?: string;
}) {
  const [uf, setUf] = useState(initialUf === "ALL" ? "ALL" : initialUf.toUpperCase());

  const filtered = useMemo(() => {
    if (uf === "ALL") return bsak.classificatorias as unknown as BsakStage[];
    const row = getBsakStageByUf(uf);
    return row ? [row] : [];
  }, [uf]);

  const groups = groupClassificatoriasByMonth(filtered);
  const totalSlots = filtered.reduce((acc, row) => acc + row.slots, 0);

  return (
    <section id={id} className="scroll-mt-28">
      <div
        className={`overflow-hidden rounded-2xl border ${
          compact ? "border-white/10" : "border-lime/25"
        } bg-black/30`}
      >
        <div
          className={`border-b px-5 py-6 md:px-8 md:py-8 ${
            compact ? "border-white/10 bg-white/5" : "border-lime/20 bg-lime/10"
          }`}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                Agenda · classificatórias
              </p>
              <h2 className="mt-2 font-display text-3xl uppercase tracking-wide text-white md:text-5xl">
                Onde você corre?
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver md:text-base">
                Escolha seu estado, veja as datas e inscreva-se na etapa com taxa de{" "}
                <span className="text-white">
                  R$ {bsak.entryFeeReais}
                </span>
                .
              </p>
            </div>
            <div className="rounded-2xl border border-lime/40 bg-racing/60 px-4 py-3 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                Vagas filtradas
              </p>
              <p className="font-display text-4xl text-white">{totalSlots}</p>
              <p className="text-xs text-silver">para a final</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <FilterChip active={uf === "ALL"} onClick={() => setUf("ALL")}>
              Todos
            </FilterChip>
            {bsakUfs.map((code) => (
              <FilterChip key={code} active={uf === code} onClick={() => setUf(code)}>
                {code}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="space-y-8 px-4 py-6 sm:px-5 md:px-8 md:py-8">
          {groups.length === 0 ? (
            <p className="text-sm text-silver">Nenhuma etapa para este filtro.</p>
          ) : (
            groups.map((group) => (
              <div key={group.month}>
                <div className="mb-3 flex items-center gap-3">
                  <span className="inline-flex min-w-[3.5rem] items-center justify-center rounded-full bg-lime px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-racing">
                    {group.month}
                  </span>
                  <h3 className="font-display text-xl uppercase tracking-wide text-white md:text-2xl">
                    {group.monthLabel}
                  </h3>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                <ul className={`grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>
                  {group.rows.map((row) => (
                    <li
                      key={row.uf}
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
                          {row.slots} vagas
                        </span>
                      </div>
                      <p className="mt-4 font-display text-xl leading-tight text-white sm:text-2xl">
                        {row.dates}
                      </p>
                      <p className="mt-1 text-xs text-silver">Janela · {row.datesShort}</p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <Link
                          href={bsakInscreverHref(row.uf)}
                          className="inline-flex items-center rounded-full bg-lime px-4 py-2 text-xs font-semibold uppercase tracking-wide text-racing transition hover:bg-white"
                        >
                          Inscrever-se · R$ {bsak.entryFeeReais}
                        </Link>
                        <Link
                          href={bsakStageHref(row.uf)}
                          className="inline-flex items-center rounded-full border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-silver transition hover:border-lime hover:text-lime"
                        >
                          Ver etapa
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          {showFinals ? (
            <div className="rounded-2xl border border-lime/50 bg-gradient-to-br from-lime/20 via-black/40 to-black/20 p-5 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                    Grande final
                  </p>
                  <h3 className="mt-2 font-display text-3xl uppercase tracking-wide text-white md:text-4xl">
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
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition ${
        active
          ? "bg-lime text-racing"
          : "border border-white/15 bg-black/30 text-silver hover:border-lime/40 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}
