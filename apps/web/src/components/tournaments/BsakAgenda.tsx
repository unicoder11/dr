"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { api, type TournamentEvent } from "@/lib/api";
import {
  bsak,
  bsakInscreverHref,
  bsakStageHref,
  bsakUfs,
  formatBRL,
  getBsakStageByUf,
  groupClassificatoriasByMonth,
  isSeasonOpen,
  isStageOpen,
  SOCIAL_PROOF_MIN,
  venueLabel,
  qualifierPrizeForUf,
  type BsakStage,
} from "@/lib/bsak";

const UF_STORAGE_KEY = "bsak-preferred-uf";

export function BsakAgenda({
  compact = false,
  initialUf = "ALL",
  preferredUf,
  onUfChange,
  showFinals = true,
  id = "agenda",
}: {
  compact?: boolean;
  initialUf?: string;
  preferredUf?: string;
  onUfChange?: (uf: string) => void;
  showFinals?: boolean;
  id?: string;
}) {
  const [uf, setUf] = useState(
    preferredUf?.toUpperCase() ||
      (initialUf === "ALL" ? "ALL" : initialUf.toUpperCase()),
  );
  const [showAll, setShowAll] = useState(false);
  const [events, setEvents] = useState<TournamentEvent[]>([]);

  useEffect(() => {
    if (preferredUf) {
      setUf(preferredUf.toUpperCase());
      return;
    }
    try {
      const saved = localStorage.getItem(UF_STORAGE_KEY);
      if (saved && getBsakStageByUf(saved)) {
        setUf(saved);
        onUfChange?.(saved);
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredUf]);

  useEffect(() => {
    api
      .tournamentEvents("BSAK")
      .then(setEvents)
      .catch(() => setEvents([]));
  }, []);

  const paidByUf = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of events) {
      if (e.uf) map[e.uf.toUpperCase()] = e.paid_count || 0;
    }
    return map;
  }, [events]);

  function selectUf(next: string) {
    const value = next.toUpperCase();
    setUf(value);
    setShowAll(false);
    onUfChange?.(value);
    trackEvent("select_stage", { uf: value, location: "agenda" });
    try {
      if (value !== "ALL") localStorage.setItem(UF_STORAGE_KEY, value);
      else localStorage.removeItem(UF_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  const seasonOpen = isSeasonOpen();
  const selected = uf !== "ALL" ? getBsakStageByUf(uf) : undefined;

  const filtered = useMemo(() => {
    if (uf === "ALL" || showAll) return bsak.classificatorias as unknown as BsakStage[];
    const row = getBsakStageByUf(uf);
    return row ? [row] : [];
  }, [uf, showAll]);

  const groups = groupClassificatoriasByMonth(filtered);
  const totalSlots = filtered.reduce((acc, row) => acc + row.slots, 0);
  const totalPaid = events.reduce((acc, e) => acc + (e.paid_count || 0), 0);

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
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
                {seasonOpen ? `Agenda ${bsak.season} · classificatórias` : `Temporada ${bsak.season}`}
              </p>
              <h2 className="mt-2 font-display text-3xl uppercase tracking-wide text-white md:text-5xl">
                Onde você larga?
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver md:text-base">
                {seasonOpen ? (
                  <>
                    Toque no seu estado. Inscrição{" "}
                    <span className="text-white">{formatBRL(bsak.entryFeeReais)}</span>
                  </>
                ) : (
                  `Calendário da temporada ${bsak.season}, com inscrições encerradas. Toque no seu estado para entrar na lista de espera`
                )}
                {seasonOpen && totalPaid >= SOCIAL_PROOF_MIN ? (
                  <>
                    {" "}
                    · <span className="text-lime">{totalPaid} pilotos</span> já no grid
                  </>
                ) : null}
                .
              </p>
            </div>
            <div className="rounded-2xl border border-lime/40 bg-racing/60 px-4 py-3 text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
                {selected ? `Vagas · ${selected.uf}` : "Vagas · final"}
              </p>
              <p className="font-display text-4xl text-white">
                {selected ? selected.slots : totalSlots}
              </p>
              <p className="text-xs text-silver">classificados</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <FilterChip active={uf === "ALL"} onClick={() => selectUf("ALL")}>
              Todos
            </FilterChip>
            {bsakUfs.map((code) => (
              <FilterChip key={code} active={uf === code} onClick={() => selectUf(code)}>
                {code}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="space-y-8 px-4 py-6 sm:px-5 md:px-8 md:py-8">
          {selected && !showAll ? (
            <StageCard
              row={selected}
              paid={paidByUf[selected.uf] || 0}
              featured
            />
          ) : null}

          {selected && !showAll ? (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="text-sm font-semibold text-lime hover:text-white"
            >
              Ver outras etapas →
            </button>
          ) : null}

          {(uf === "ALL" || showAll) && groups.length === 0 ? (
            <p className="text-sm text-silver">Nenhuma etapa para este filtro.</p>
          ) : null}

          {(uf === "ALL" || showAll) &&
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
                    <li key={row.uf}>
                      <StageCard
                        row={row}
                        paid={paidByUf[row.uf] || 0}
                        featured={selected?.uf === row.uf}
                        onSelect={() => selectUf(row.uf)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}

          {showFinals ? (
            <div className="rounded-2xl border border-lime/50 bg-gradient-to-br from-lime/20 via-black/40 to-black/20 p-5 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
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
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-silver">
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

function StageCard({
  row,
  paid,
  featured,
  onSelect,
}: {
  row: BsakStage;
  paid: number;
  featured?: boolean;
  onSelect?: () => void;
}) {
  const prize = qualifierPrizeForUf(row.uf);
  const open = isStageOpen(row);
  const hint = [
    open ? venueLabel(row.uf) : "Inscrições encerradas",
    open && paid >= SOCIAL_PROOF_MIN ? `${paid} inscritos` : "",
    prize ? `1º ${open ? "leva" : "lugar:"} ${formatBRL(prize.places[0])}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={`rounded-2xl border p-4 transition md:p-5 ${
        featured
          ? "border-lime/50 bg-lime/10"
          : "border-white/10 bg-black/35 hover:border-lime/40"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">
            {row.uf}
            {featured ? " · sua etapa" : ""}
          </p>
          <h4 className="mt-1 font-display text-2xl uppercase tracking-wide text-white">
            {row.stage}
          </h4>
        </div>
        <span className="shrink-0 rounded-full border border-lime/35 bg-lime/15 px-3 py-1 text-xs font-semibold text-lime">
          {row.slots} vagas → final
        </span>
      </div>
      <p className="mt-4 font-display text-xl leading-tight text-white sm:text-2xl">
        {row.dates}
      </p>
      <p className="mt-1 text-xs text-silver">
        {hint}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={bsakInscreverHref(row.uf)}
          className="inline-flex items-center rounded-full bg-lime px-4 py-2 text-xs font-semibold uppercase tracking-wide text-racing transition hover:bg-white"
          onClick={onSelect}
        >
          {open ? `Inscrever-se · ${formatBRL(bsak.entryFeeReais)}` : "Entrar na lista de espera"}
        </Link>
        <Link
          href={bsakStageHref(row.uf)}
          className="inline-flex items-center rounded-full border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-silver transition hover:border-lime hover:text-lime"
        >
          Ver etapa
        </Link>
      </div>
    </div>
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
