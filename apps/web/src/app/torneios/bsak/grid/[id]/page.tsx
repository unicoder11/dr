"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { trackPurchase } from "@/lib/analytics";
import { friendlyError } from "@/lib/errors";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { CompleteProfilePanel } from "@/components/tournaments/CompleteProfilePanel";
import {
  api,
  type TournamentRegistration,
  type TournamentStagePulse,
} from "@/lib/api";
import {
  bsak,
  bsakEventSlug,
  bsakGridHref,
  bsakInscreverHref,
  bsakStageHref,
  formatBRL,
  formatSlotRange,
  getBsakStageByUf,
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

type ChecklistKey =
  | "docs"
  | "weight"
  | "helmet"
  | "arrive"
  | "briefing"
  | "share";

const CHECKLIST: { key: ChecklistKey; label: string }[] = [
  { key: "docs", label: "Documento com foto e inscrição salva no celular" },
  { key: "weight", label: "Peso corporal conferido (mín. 60 kg)" },
  { key: "helmet", label: "Capacete e equipamento prontos" },
  { key: "arrive", label: "Chegar 30 min antes do turno" },
  { key: "briefing", label: "Ler regras da etapa e briefing" },
  { key: "share", label: "Compartilhar sua vaga com a galera" },
];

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

function padGrid(n: number) {
  return String(Math.max(1, n)).padStart(3, "0");
}

function icsDate(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function downloadICS(reg: TournamentRegistration) {
  if (!reg.slot_starts_at) return;
  const start = new Date(reg.slot_starts_at);
  const end = reg.slot_ends_at
    ? new Date(reg.slot_ends_at)
    : new Date(start.getTime() + 20 * 60 * 1000);
  const title = `BSAK ${reg.event_uf} · ${reg.callsign || reg.full_name || "Piloto"}`;
  const desc = [
    `Turno de classificatória BSAK — ${reg.event_stage_name}`,
    `Nome de guerra: ${reg.callsign || "—"}`,
    `Grid: #${padGrid(reg.grid_number || 1)}`,
    `Link: ${typeof window !== "undefined" ? window.location.href : ""}`,
  ].join("\\n");

  const alarms = [
    { minutes: 7 * 24 * 60, label: "D-7 BSAK" },
    { minutes: 24 * 60, label: "D-1 BSAK" },
    { minutes: 120, label: "2h antes do turno" },
  ];

  const alarmBlocks = alarms
    .map(
      (a) => `BEGIN:VALARM
TRIGGER:-PT${a.minutes}M
ACTION:DISPLAY
DESCRIPTION:${a.label}
END:VALARM`,
    )
    .join("\n");

  const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Desafios Reais//BSAK//PT
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:bsak-${reg.id}@desafiosreais.com
DTSTAMP:${icsDate(new Date())}
DTSTART:${icsDate(start)}
DTEND:${icsDate(end)}
SUMMARY:${title}
DESCRIPTION:${desc}
LOCATION:Kartódromo · etapa ${reg.event_stage_name}
STATUS:CONFIRMED
${alarmBlocks}
END:VEVENT
END:VCALENDAR`;

  const blob = new Blob([ics.replace(/\n/g, "\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bsak-${reg.event_uf}-${reg.callsign || "piloto"}.ics`;
  a.click();
  URL.revokeObjectURL(url);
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
  slot_starts_at: new Date(
    Date.now() + 1000 * 60 * 60 * 24 * 47 + 1000 * 60 * 60 * 9,
  ).toISOString(),
  slot_ends_at: new Date(
    Date.now() + 1000 * 60 * 60 * 24 * 47 + 1000 * 60 * 60 * 9 + 1000 * 60 * 20,
  ).toISOString(),
  event_slug: bsakEventSlug("AM"),
  event_uf: "AM",
  event_stage_name: "Amazonas",
  event_dates_label: "15–18 e 22–24 FEV",
  grid_number: 47,
  profile_complete: true,
};

const PREVIEW_PULSE: TournamentStagePulse = {
  uf: "AM",
  stage_name: "Amazonas",
  slug: bsakEventSlug("AM"),
  paid_count: 48,
  callsigns: [
    "Dotti",
    "Falcão",
    "Raio",
    "Shadow",
    "Nitro",
    "Apex",
    "Furacão",
    "Ghost",
    "Volt",
    "Lynx",
  ],
};

export default function BsakGridPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const isPreview = id === "preview";
  const { user, loading: authLoading } = useAuth();
  const [reg, setReg] = useState<TournamentRegistration | null>(
    isPreview ? PREVIEW_REG : null,
  );
  const [pulse, setPulse] = useState<TournamentStagePulse | null>(
    isPreview ? PREVIEW_PULSE : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [wow, setWow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checks, setChecks] = useState<Record<ChecklistKey, boolean>>({
    docs: false,
    weight: false,
    helmet: false,
    arrive: false,
    briefing: false,
    share: false,
  });

  useEffect(() => {
    if (isPreview) {
      setReg(PREVIEW_REG);
      setPulse(PREVIEW_PULSE);
      return;
    }
    if (authLoading) return;
    if (!user) return;
    if (!id) return;
    api
      .myTournamentRegistration(id)
      .then((row) => {
        setReg(row);
        const key = row.event_slug || bsakEventSlug(row.event_uf || "");
        return api.tournamentStagePulse(key).then(setPulse).catch(() => null);
      })
      .catch((e) =>
        setError(
          e instanceof Error && e.message === "not_found"
            ? "Essa vaga não está na sua conta."
            : friendlyError(e),
        ),
      );
  }, [authLoading, user, id, isPreview]);

  // Volta do Mercado Pago: confere o pagamento até o webhook chegar.
  const pendingId = reg?.payment_status === "pending" ? reg.id : null;
  useEffect(() => {
    const search = new URLSearchParams(window.location.search);
    if (!pendingId || !search.has("payment")) return;
    const paymentId = search.get("payment_id") || undefined;
    let tries = 0;
    let stopped = false;
    let timer = 0;
    setChecking(true);
    const check = async () => {
      const row = await (paymentId
        ? api.confirmTournamentPay(pendingId, paymentId).catch(() => null)
        : api.myTournamentRegistration(pendingId).catch(() => null));
      if (stopped) return;
      if (row?.payment_status === "paid") {
        setReg(row);
        setChecking(false);
        return;
      }
      if (++tries >= 30) {
        setChecking(false);
        return;
      }
      timer = window.setTimeout(check, 5000);
    };
    void check();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [pendingId]);

  // Compra medida só com pagamento confirmado pela API, uma vez por inscrição.
  useEffect(() => {
    if (isPreview || reg?.payment_status !== "paid") return;
    if (!new URLSearchParams(window.location.search).has("payment")) return;
    const key = `bsak-purchase-${reg.id}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    trackPurchase({
      transaction_id: reg.id,
      item_id: "bsak",
      item_name: "Inscrição BSAK",
      value: reg.fee_cents / 100,
    });
  }, [reg, isPreview]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!reg || reg.payment_status !== "paid" || !reg.profile_complete) return;
    const key = `bsak-wow-${reg.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    setWow(true);
    const t = window.setTimeout(() => setWow(false), 4200);
    return () => window.clearTimeout(t);
  }, [reg]);

  useEffect(() => {
    if (!reg) return;
    try {
      const raw = localStorage.getItem(`bsak-check-${reg.id}`);
      if (!raw) return;
      setChecks((prev) => ({ ...prev, ...JSON.parse(raw) }));
    } catch {
      /* ignore */
    }
  }, [reg]);

  function toggleCheck(key: ChecklistKey) {
    setChecks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (reg) localStorage.setItem(`bsak-check-${reg.id}`, JSON.stringify(next));
      return next;
    });
  }

  const remain = useMemo(
    () => calcRemain(reg?.slot_starts_at, reg?.slot_ends_at, now),
    [reg?.slot_starts_at, reg?.slot_ends_at, now],
  );

  const remainingPct = useMemo(() => {
    if (!reg?.created_at || !reg.slot_starts_at) return 0;
    const created = new Date(reg.created_at).getTime();
    const start = new Date(reg.slot_starts_at).getTime();
    if (now >= start) return 0;
    if (start <= created) return 0;
    return Math.max(0, Math.min(100, ((start - now) / (start - created)) * 100));
  }, [reg?.created_at, reg?.slot_starts_at, now]);

  const stageMeta = getBsakStageByUf(reg?.event_uf || "");
  const entriesGoal = stageMeta?.entries ?? 0;
  const paidCount = pulse?.paid_count ?? 0;
  const fillPct =
    entriesGoal > 0 ? Math.min(100, Math.round((paidCount / entriesGoal) * 100)) : 0;
  const gridNo = padGrid(reg?.grid_number || (isPreview ? 47 : 1));
  const checkDone = CHECKLIST.filter((c) => checks[c.key]).length;

  const timeline = useMemo(() => {
    if (!reg?.slot_starts_at) return [];
    const start = new Date(reg.slot_starts_at).getTime();
    const paidAt = reg.paid_at ? new Date(reg.paid_at).getTime() : new Date(reg.created_at).getTime();
    return [
      {
        id: "paid",
        title: "Inscrição paga",
        at: paidAt,
        done: reg.payment_status === "paid",
        hint: "Vaga travada no grid",
      },
      {
        id: "checkin",
        title: "Check-in digital",
        at: start - 7 * 86_400_000,
        done: now >= start - 7 * 86_400_000,
        hint: "D-7 · confirme dados e checklist",
      },
      {
        id: "briefing",
        title: "Briefing / regras",
        at: start - 86_400_000,
        done: now >= start - 86_400_000,
        hint: "D-1 · leia o protocolo da etapa",
      },
      {
        id: "race",
        title: "Dia da prova · seu turno",
        at: start,
        done: now >= start,
        hint: "Time attack de 2 voltas",
      },
      {
        id: "result",
        title: "Resultado da etapa",
        at: start + 6 * 3_600_000,
        done: now >= start + 6 * 3_600_000,
        hint: "Volta aqui para ver o resultado",
      },
    ];
  }, [reg, now]);

  function markShared() {
    if (!reg) return;
    setChecks((prev) => {
      const next = { ...prev, share: true };
      localStorage.setItem(`bsak-check-${reg.id}`, JSON.stringify(next));
      return next;
    });
  }

  async function buildStoryCard() {
    if (!reg) return null;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, "#0b1a12");
    g.addColorStop(1, "#051008");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.fillStyle = "#c7f000";
    ctx.font = "700 42px sans-serif";
    ctx.fillText(`BSAK ${bsak.season}`, 80, 220);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 96px sans-serif";
    ctx.fillText(reg.callsign || reg.full_name || "PILOTO", 80, 360);
    ctx.fillStyle = "#c7f000";
    ctx.font = "800 140px sans-serif";
    ctx.fillText(`#${gridNo}`, 80, 540);
    ctx.fillStyle = "#b8c4b4";
    ctx.font = "500 40px sans-serif";
    ctx.fillText(`${reg.event_uf} · ${reg.event_stage_name || ""}`, 80, 640);
    ctx.fillText(formatSlotRange(reg.slot_starts_at, reg.slot_ends_at), 80, 700);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 36px sans-serif";
    ctx.fillText("Estou no grid. Te vejo na pista.", 80, 860);
    return new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/png");
    });
  }

  async function shareGrid() {
    if (!reg) return;
    const text = [
      `Estou no grid BSAK ${reg.event_uf}!`,
      `Nome de guerra: ${reg.callsign || reg.full_name}`,
      `Piloto #${gridNo} · ${formatSlotRange(reg.slot_starts_at, reg.slot_ends_at)}`,
      // O grid é privado; quem recebe precisa cair na página pública da etapa.
      `Vem também: ${window.location.origin}${bsakStageHref(reg.event_uf || "")}?ref=piloto`,
    ]
      .filter(Boolean)
      .join("\n");
    try {
      const blob = await buildStoryCard();
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], `bsak-${reg.event_uf}-${gridNo}.png`, {
          type: "image/png",
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "BSAK · estou no grid",
            text,
            files: [file],
          });
          markShared();
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: "BSAK · estou no grid", text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }
      markShared();
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
        markShared();
      } catch {
        /* ignore */
      }
    }
  }

  async function downloadStoryCard() {
    const blob = await buildStoryCard();
    if (!blob || !reg) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bsak-stories-${reg.event_uf}-${gridNo}.png`;
    a.click();
    URL.revokeObjectURL(url);
    markShared();
  }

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
          <p className="mt-3 text-silver">
            {error}
          </p>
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
  const profileComplete = Boolean(reg.profile_complete && reg.slot_starts_at);
  const needsProfile = paid && !profileComplete;
  const slotDay = reg.slot_starts_at
    ? format(new Date(reg.slot_starts_at), "EEEE, dd 'de' MMMM", { locale: ptBR })
    : needsProfile
      ? "Escolha o dia"
      : reg.event_dates_label;
  const slotRange = needsProfile
    ? "Pendente"
    : formatSlotRange(reg.slot_starts_at, reg.slot_ends_at);
  const waText = encodeURIComponent(
    `Lembrete BSAK ${reg.event_uf}: sou ${reg.callsign || reg.full_name}, grid #${gridNo}, turno ${slotRange}. ${typeof window !== "undefined" ? window.location.href : ""}`,
  );
  const mailSubject = encodeURIComponent(`BSAK ${reg.event_uf} · grid #${gridNo}`);
  const mailBody = encodeURIComponent(
    `Sua vaga no asfalto está travada.\n\nPiloto: ${reg.callsign || reg.full_name}\nEtapa: ${reg.event_stage_name}\nTurno: ${slotDay} · ${slotRange}\nLink: ${typeof window !== "undefined" ? window.location.href : ""}`,
  );

  return (
    <GlassShell bg={bsak.banner}>
      {wow ? (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-racing/70 backdrop-blur-sm">
          <div className="animate-pulse text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-lime">
              Luzes apagadas
            </p>
            <p className="mt-3 font-display text-6xl text-white md:text-8xl">GRID LOCKED</p>
            <p className="mt-4 font-display text-3xl text-lime">#{gridNo}</p>
          </div>
        </div>
      ) : null}

      <div className="mx-auto max-w-3xl pb-16">
        {needsProfile ? (
          <div className="mb-5">
            <CompleteProfilePanel
              reg={reg}
              onDone={(next) => {
                setReg(next);
                const key = next.event_slug || bsakEventSlug(next.event_uf || "");
                void api.tournamentStagePulse(key).then(setPulse).catch(() => null);
              }}
            />
          </div>
        ) : null}

        {needsProfile ? null : (
        <>
        <div className="relative overflow-hidden rounded-[2rem] border border-lime/35 bg-gradient-to-br from-lime/20 via-black/50 to-racing/80 p-6 shadow-[0_0_80px_rgba(184,255,60,0.18)] md:p-10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-lime/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-lime">
                {needsProfile
                  ? "Pagamento confirmado · complete o perfil"
                  : paid
                    ? "Sua vaga no asfalto está travada"
                    : "Reserva pendente"}
              </p>
              <h1 className="mt-3 font-display text-5xl leading-none text-white md:text-7xl">
                {reg.callsign || reg.full_name || user?.display_name || "Piloto"}
              </h1>
              <p className="mt-3 text-lg text-silver">
                {reg.full_name ? `${reg.full_name} · ` : ""}
                {reg.instagram
                  ? `@${String(reg.instagram).replace(/^@/, "")} · `
                  : ""}
                {reg.event_stage_name} ({reg.event_uf})
              </p>
            </div>
            {paid && profileComplete ? (
              <div className="rounded-2xl border border-lime/40 bg-black/40 px-5 py-4 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-silver">
                  Número no grid
                </p>
                <p className="mt-1 font-display text-5xl text-lime">#{gridNo}</p>
              </div>
            ) : null}
          </div>

          <div className="relative mt-8 grid gap-3 sm:grid-cols-3">
            <Meta label="Etapa" value={`${reg.event_uf} · ${reg.event_stage_name}`} />
            <Meta label="Dia" value={slotDay || "—"} />
            <Meta label="Horário" value={slotRange} />
          </div>

          {needsProfile ? (
            <div className="relative mt-8 rounded-2xl border border-lime/30 bg-lime/10 px-5 py-5">
              <p className="font-display text-2xl text-white">Falta escolher o turno</p>
              <p className="mt-2 text-sm text-silver">
                Preencha nome de guerra, dados e horário acima para travar o grid.
              </p>
            </div>
          ) : paid ? (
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
                        : "A barra começa cheia e esvazia até a largada."}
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

              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={() => void shareGrid()}>
                  {copied ? "Copiado!" : "Compartilhar vaga"}
                </Button>
                <Button variant="ghost" onClick={() => void downloadStoryCard()}>
                  Card p/ Stories
                </Button>
                <Button variant="ghost" onClick={() => downloadICS(reg)}>
                  Salvar no calendário
                </Button>
              </div>
            </div>
          ) : (
            <div className="relative mt-8 rounded-2xl border border-amber-300/40 bg-amber-400/10 px-5 py-5">
              <p className="font-display text-2xl text-amber-200">
                {checking ? "Conferindo seu pagamento…" : "Aguardando pagamento"}
              </p>
              <p className="mt-2 text-sm text-silver">
                {checking
                  ? "Se você já pagou, não pague de novo. A confirmação costuma levar poucos instantes."
                  : "Se você já pagou, a confirmação aparece aqui. Se ainda não, finalize para garantir a vaga."}
              </p>
              {!checking ? (
                <Button href={bsakInscreverHref(reg.event_uf || "")} className="mt-4">
                  Continuar pagamento
                </Button>
              ) : null}
            </div>
          )}
        </div>

        {paid && profileComplete ? (
          <>
            <section className="mt-5 grid gap-4 md:grid-cols-2">
              <GlassPanel className="!rounded-2xl p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                  Clima da etapa
                </p>
                <p className="mt-3 font-display text-4xl text-white">
                  {paidCount}
                  <span className="text-xl text-silver">
                    {entriesGoal ? ` / ${entriesGoal}` : ""}
                  </span>
                </p>
                <p className="mt-1 text-sm text-silver">pilotos confirmados em {reg.event_stage_name}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-lime" style={{ width: `${fillPct}%` }} />
                </div>
                <p className="mt-2 text-xs text-silver">{fillPct}% da meta da etapa</p>
              </GlassPanel>

              <GlassPanel className="!rounded-2xl p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                  Card do piloto
                </p>
                <div className="mt-4 rounded-2xl border border-white/10 bg-gradient-to-br from-lime/25 to-black/60 p-5">
                  <p className="text-[10px] uppercase tracking-[0.28em] text-lime">BSAK {bsak.season}</p>
                  <p className="mt-2 font-display text-4xl text-white">
                    {reg.callsign || "Piloto"}
                  </p>
                  <p className="mt-1 text-sm text-silver">
                    #{gridNo} · {reg.event_uf} · {slotRange}
                  </p>
                  <p className="mt-4 text-xs text-silver">
                    Taxa {formatBRL((reg.fee_cents || bsak.entryFeeCents) / 100)} · confirmada
                  </p>
                </div>
              </GlassPanel>
            </section>

            <GlassPanel className="mt-5 !rounded-2xl p-5 md:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                Linha do tempo
              </p>
              <ol className="mt-5 space-y-4">
                {timeline.map((item, i) => (
                  <li key={item.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`h-3 w-3 rounded-full ${
                          item.done ? "bg-lime" : "border border-white/30"
                        }`}
                      />
                      {i < timeline.length - 1 ? (
                        <div className="mt-1 w-px flex-1 bg-white/15" />
                      ) : null}
                    </div>
                    <div className="pb-2">
                      <p className={`font-display text-xl ${item.done ? "text-white" : "text-silver"}`}>
                        {item.title}
                      </p>
                      <p className="text-xs text-silver">
                        {format(new Date(item.at), "dd MMM yyyy · HH:mm", { locale: ptBR })} ·{" "}
                        {item.hint}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </GlassPanel>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <GlassPanel className="!rounded-2xl p-5">
                <div className="flex items-end justify-between gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                    Checklist do piloto
                  </p>
                  <p className="text-xs text-silver">
                    {checkDone}/{CHECKLIST.length}
                  </p>
                </div>
                <ul className="mt-4 space-y-3">
                  {CHECKLIST.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => toggleCheck(item.key)}
                        className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left text-sm transition ${
                          checks[item.key]
                            ? "border-lime/40 bg-lime/10 text-white"
                            : "border-white/10 bg-black/25 text-silver hover:border-white/25"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                            checks[item.key] ? "bg-lime text-racing" : "border border-white/25"
                          }`}
                        >
                          {checks[item.key] ? "✓" : ""}
                        </span>
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </GlassPanel>

              <GlassPanel className="!rounded-2xl p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                  Lembretes
                </p>
                <p className="mt-2 text-sm text-silver">
                  D-7, D-1 e 2h antes do turno. Salve no calendário ou mande para você no WhatsApp.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-silver">
                  <li>· Check-in digital · 7 dias antes</li>
                  <li>· Briefing · 1 dia antes</li>
                  <li>· Aquecimento · 2 horas antes</li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button variant="ghost" onClick={() => downloadICS(reg)}>
                    .ics com alarmes
                  </Button>
                  <Button
                    variant="ghost"
                    href={`https://wa.me/?text=${waText}`}
                  >
                    WhatsApp
                  </Button>
                  <Button
                    variant="ghost"
                    href={`mailto:${reg.email || ""}?subject=${mailSubject}&body=${mailBody}`}
                  >
                    E-mail
                  </Button>
                </div>
              </GlassPanel>
            </div>

            <GlassPanel className="mt-5 !rounded-2xl p-5 md:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                Muro de nomes de guerra · {reg.event_uf}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(pulse?.callsigns?.length ? pulse.callsigns : [reg.callsign || "Você"]).map(
                  (name) => {
                    const mine =
                      name.toLowerCase() === String(reg.callsign || "").toLowerCase();
                    return (
                      <span
                        key={name}
                        className={`rounded-full px-3 py-1.5 text-sm ${
                          mine
                            ? "bg-lime font-semibold text-racing"
                            : "border border-white/15 text-silver"
                        }`}
                      >
                        {name}
                      </span>
                    );
                  },
                )}
              </div>
            </GlassPanel>

            <GlassPanel className="mt-5 !rounded-2xl p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                Depois da prova
              </p>
              <p className="mt-3 font-display text-3xl text-white">
                {remain.finished ? "Resultado em breve" : "Resultado aparece aqui"}
              </p>
              <p className="mt-2 text-sm text-silver">
                Guarde este link. Após o seu turno, voltamos com classificação e foto da etapa no
                mesmo lugar.
              </p>
            </GlassPanel>
          </>
        ) : null}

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
        </>
        )}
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
