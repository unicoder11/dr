"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { api, type TournamentRegistration } from "@/lib/api";
import {
  bsak,
  bsakGridHref,
  bsakInscreverHref,
  bsakStageHref,
  formatBRL,
  formatSlotRange,
} from "@/lib/bsak";

type Remain = {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
  finished: boolean;
};

function calcRemain(targetIso?: string, endIso?: string, nowMs = Date.now()): Remain {
  if (!targetIso) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, started: false, finished: true };
  }
  const start = new Date(targetIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : start;
  const toStart = start - nowMs;
  if (toStart > 0) {
    const days = Math.floor(toStart / 86_400_000);
    const hours = Math.floor((toStart % 86_400_000) / 3_600_000);
    const minutes = Math.floor((toStart % 3_600_000) / 60_000);
    const seconds = Math.floor((toStart % 60_000) / 1000);
    return { totalMs: toStart, days, hours, minutes, seconds, started: false, finished: false };
  }
  if (nowMs < end) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, started: true, finished: false };
  }
  return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, started: true, finished: true };
}

const PREVIEW_REG: TournamentRegistration = {
  id: "preview",
  event_id: "preview-event",
  user_id: "preview-user",
  fee_cents: bsak.entryFeeCents,
  currency: "BRL",
  method: "pix",
  payment_status: "paid",
  created_at: new Date().toISOString(),
  paid_at: new Date().toISOString(),
  full_name: "Nicolas Dotti",
  callsign: "Dotti",
  cpf: "00000000000",
  phone: "11999999999",
  email: "piloto@desafiosreais.com",
  instagram: "dotti",
  weight_kg: 75,
  slot_starts_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 47 + 1000 * 60 * 60 * 9).toISOString(),
  slot_ends_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 47 + 1000 * 60 * 60 * 9 + 1000 * 60 * 20).toISOString(),
  event_slug: "bsak-2026-am",
  event_uf: "AM",
  event_stage_name: "Amazonas",
  event_dates_label: "15–18 e 22–24 FEV",
};

export default function BsakGridPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const isPreview = id === "preview";
  const { user, loading: authLoading } = useAuth();
  const [reg, setReg] = useState<TournamentRegistration | null>(isPreview ? PREVIEW_REG : null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (isPreview) {
      setReg(PREVIEW_REG);
      return;
    }
    if (authLoading) return;
    if (!user) return;
    if (!id) return;
    api
      .myTournamentRegistration(id)
      .then(setReg)
      .catch((e) => setError(e instanceof Error ? e.message : "erro"));
  }, [authLoading, user, id, isPreview]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const remain = useMemo(
    () => calcRemain(reg?.slot_starts_at, reg?.slot_ends_at, now),
    [reg?.slot_starts_at, reg?.slot_ends_at, now],
  );

  // Remaining wait: full right after signup, empties as the slot approaches.
  const remainingPct = useMemo(() => {
    if (!reg?.created_at || !reg.slot_starts_at) return 0;
    const created = new Date(reg.created_at).getTime();
    const start = new Date(reg.slot_starts_at).getTime();
    if (now >= start) return 0;
    if (start <= created) return 0;
    const pct = ((start - now) / (start - created)) * 100;
    return Math.max(0, Math.min(100, pct));
  }, [reg?.created_at, reg?.slot_starts_at, now]);

  if (!isPreview && authLoading) {
    return <div className="px-6 py-28 text-center text-silver">Carregando grid…</div>;
  }

  if (!isPreview && !user) {
    return (
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7 text-center">
          <h1 className="font-display text-4xl text-white">Entre para ver sua vaga</h1>
          <p className="mt-3 text-silver">Sua inscrição BSAK fica salva na sua conta.</p>
          <Button href={`/entrar?next=${encodeURIComponent(bsakGridHref(id))}`} className="mt-6">
            Entrar
          </Button>
        </GlassPanel>
      </GlassShell>
    );
  }

  if (error) {
    return (
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7 text-center">
          <h1 className="font-display text-4xl text-white">Inscrição não encontrada</h1>
          <p className="mt-3 text-silver">{error === "not_found" ? "Essa vaga não está na sua conta." : error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button href="/app">Minha área</Button>
            <Button href="/torneios/bsak#agenda" variant="ghost">
              Ver etapas
            </Button>
          </div>
        </GlassPanel>
      </GlassShell>
    );
  }

  if (!reg) {
    return <div className="px-6 py-28 text-center text-silver">Abrindo sua vaga no grid…</div>;
  }

  const paid = reg.payment_status === "paid";
  const slotDay = reg.slot_starts_at
    ? format(new Date(reg.slot_starts_at), "EEEE, dd 'de' MMMM", { locale: ptBR })
    : reg.event_dates_label;
  const slotRange = formatSlotRange(reg.slot_starts_at, reg.slot_ends_at);

  return (
    <GlassShell bg={bsak.banner}>
      <div className="mx-auto max-w-3xl pb-16">
        <div className="relative overflow-hidden rounded-[2rem] border border-lime/35 bg-gradient-to-br from-lime/20 via-black/50 to-racing/80 p-6 shadow-[0_0_80px_rgba(184,255,60,0.18)] md:p-10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-lime/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

          <p className="relative text-[11px] font-semibold uppercase tracking-[0.35em] text-lime">
            {paid ? "Você está no grid" : "Reserva pendente"}
          </p>
          <h1 className="relative mt-3 font-display text-5xl leading-none text-white md:text-7xl">
            {reg.callsign || reg.full_name || user?.display_name || "Piloto"}
          </h1>
          <p className="relative mt-3 text-lg text-silver">
            {reg.full_name ? `${reg.full_name} · ` : ""}
            @{String(reg.instagram || user?.username || "").replace(/^@/, "")} ·{" "}
            {reg.event_stage_name} ({reg.event_uf})
          </p>

          <div className="relative mt-8 grid gap-3 sm:grid-cols-3">
            <Meta label="Etapa" value={`${reg.event_uf} · ${reg.event_stage_name}`} />
            <Meta label="Dia" value={slotDay || "—"} />
            <Meta label="Turno 20 min" value={slotRange} />
          </div>

          {paid ? (
            <div className="relative mt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
                    Contagem para a classificatória
                  </p>
                  <p className="mt-1 text-sm text-silver">
                    {remain.finished
                      ? "Seu turno já passou — boa prova."
                      : remain.started
                        ? "É agora. Seu turno está rolando."
                        : "Falta pouco para você acelerar."}
                  </p>
                </div>
                <p className="font-display text-2xl text-white">{Math.round(remainingPct)}%</p>
              </div>

              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-lime transition-[width] duration-1000 ease-linear"
                  style={{ width: `${remainingPct}%` }}
                />
              </div>

              {!remain.finished && !remain.started ? (
                <div className="mt-6 grid grid-cols-4 gap-2 md:gap-3">
                  <Tick value={remain.days} label="dias" />
                  <Tick value={remain.hours} label="horas" />
                  <Tick value={remain.minutes} label="min" />
                  <Tick value={remain.seconds} label="seg" />
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-lime/40 bg-lime/15 px-5 py-6 text-center">
                  <p className="font-display text-4xl text-lime md:text-5xl">
                    {remain.started && !remain.finished ? "NO GRID" : "CHECKERED"}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="relative mt-8 rounded-2xl border border-amber-300/40 bg-amber-400/10 px-5 py-5">
              <p className="font-display text-2xl text-amber-200">Aguardando pagamento</p>
              <p className="mt-2 text-sm text-silver">
                Sua vaga ainda não está confirmada. Finalize o Pix ou cartão para entrar no grid.
              </p>
              <Button
                href={bsakInscreverHref(reg.event_uf || "")}
                className="mt-4"
              >
                Continuar pagamento
              </Button>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <GlassPanel className="!rounded-2xl p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
              Dados do piloto
            </p>
            <ul className="mt-3 space-y-2 text-sm text-silver">
              <li>
                <span className="text-white">Nome:</span> {reg.full_name || "—"}
              </li>
              <li>
                <span className="text-white">Nome de guerra:</span> {reg.callsign || "—"}
              </li>
              <li>
                <span className="text-white">Peso corporal:</span>{" "}
                {reg.weight_kg != null ? `${reg.weight_kg} kg` : "—"}
              </li>
              <li>
                <span className="text-white">Contato:</span> {reg.phone || "—"}
              </li>
              <li>
                <span className="text-white">E-mail:</span> {reg.email || reg.user_email || "—"}
              </li>
            </ul>
          </GlassPanel>

          <GlassPanel className="!rounded-2xl p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
              Status da inscrição
            </p>
            <p className="mt-3 font-display text-3xl text-white">
              {paid ? "Confirmada" : "Pendente"}
            </p>
            <p className="mt-2 text-sm text-silver">
              Taxa {formatBRL((reg.fee_cents || bsak.entryFeeCents) / 100)} ·{" "}
              {reg.method?.toUpperCase() || "—"}
            </p>
            <p className="mt-4 text-xs text-silver">
              Guarde este link. Você pode acompanhar a contagem até o seu turno de 20 minutos.
            </p>
          </GlassPanel>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/app">Minha área</Button>
          <Button href={bsakStageHref(reg.event_uf || "")} variant="ghost">
            Ver etapa
          </Button>
          <Button href="/torneios/bsak" variant="ghost">
            BSAK
          </Button>
        </div>
      </div>
    </GlassShell>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">{label}</p>
      <p className="mt-1 font-display text-xl capitalize text-white">{value}</p>
    </div>
  );
}

function Tick({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/45 px-2 py-4 text-center md:px-3">
      <p className="font-display text-3xl text-lime md:text-5xl">
        {String(value).padStart(2, "0")}
      </p>
      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">
        {label}
      </p>
    </div>
  );
}
