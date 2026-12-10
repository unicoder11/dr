"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import QRCode from "qrcode";
import {
  api,
  type TournamentEvent,
  type TournamentRegistration,
  type TournamentTimeSlot,
} from "@/lib/api";
import { pixCopiaECola } from "@/lib/pix";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import {
  bsak,
  bsakEventSlug,
  bsakGridHref,
  bsakStageHref,
  formatBRL,
  formatSlotRange,
  getBsakStageByUf,
} from "@/lib/bsak";

type Step = "dados" | "agenda" | "pagar";
type DadosKey =
  | "fullName"
  | "callsign"
  | "cpf"
  | "phone"
  | "email"
  | "instagram"
  | "weight"
  | "password"
  | "password2";

export default function BsakInscreverPage() {
  return (
    <Suspense fallback={<div className="px-6 py-28 text-center text-silver">Carregando…</div>}>
      <InscreverInner />
    </Suspense>
  );
}

function InscreverInner() {
  const router = useRouter();
  const search = useSearchParams();
  const uf = (search.get("uf") || "").toUpperCase();
  const stage = getBsakStageByUf(uf);
  const { user, loading: authLoading, setUser } = useAuth();

  const [step, setStep] = useState<Step>("dados");
  const [dadosIndex, setDadosIndex] = useState(0);
  const [event, setEvent] = useState<TournamentEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState("");
  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [done, setDone] = useState(false);
  const [pendingReg, setPendingReg] = useState<TournamentRegistration | null>(null);
  const [holdReady, setHoldReady] = useState(false);

  const [fullName, setFullName] = useState("");
  const [callsign, setCallsign] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [instagram, setInstagram] = useState("");
  const [weight, setWeight] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");

  const [selectedDateKey, setSelectedDateKey] = useState<string>("");
  const [slots, setSlots] = useState<TournamentTimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TournamentTimeSlot | null>(null);

  const nextPath = `/torneios/bsak/inscrever?uf=${uf}`;
  const eventKey = bsakEventSlug(uf || "xx");
  const needsAccount = !user;

  const dadosSteps = useMemo(() => {
    const base: { key: DadosKey; title: string; hint?: string }[] = [
      { key: "fullName", title: "Qual é o seu nome completo?" },
      {
        key: "callsign",
        title: "Qual é o seu nome de guerra?",
        hint: "Como quer ser chamado no grid",
      },
      { key: "cpf", title: "Qual é o seu CPF?" },
      { key: "phone", title: "Telefone / WhatsApp" },
      { key: "email", title: "Qual é o seu e-mail?" },
      { key: "instagram", title: "Qual é o seu Instagram?", hint: "Com ou sem @" },
      {
        key: "weight",
        title: "Qual é o seu peso corporal?",
        hint: "Mínimo 60 kg",
      },
    ];
    if (needsAccount) {
      base.push(
        {
          key: "password",
          title: "Crie ou digite sua senha",
          hint: "Nova conta: mín. 8. Se o e-mail já existe, use a senha da conta.",
        },
        { key: "password2", title: "Confirme a senha" },
      );
    }
    return base;
  }, [needsAccount]);

  const currentDados = dadosSteps[Math.min(dadosIndex, dadosSteps.length - 1)];

  useEffect(() => {
    if (!stage) return;
    api
      .tournamentEvent(eventKey)
      .then(setEvent)
      .catch((e) => setError(e instanceof Error ? e.message : "erro"));
  }, [stage, eventKey]);

  useEffect(() => {
    if (authLoading || !user) return;
    setFullName((v) => v || user.display_name || "");
    setEmail((v) => v || user.email || "");
  }, [authLoading, user]);

  useEffect(() => {
    if (dadosIndex >= dadosSteps.length) setDadosIndex(Math.max(0, dadosSteps.length - 1));
  }, [dadosIndex, dadosSteps.length]);

  const availableDates = useMemo(() => {
    const fromApi = (event?.session_dates || []).map((d) => d.slice(0, 10));
    const fromStage = stage?.sessionDates ? [...stage.sessionDates] : [];
    const merged = fromApi.length > 0 ? fromApi : fromStage;
    return [...new Set(merged)].sort();
  }, [event, stage]);

  const datesByMonth = useMemo(() => {
    const groups: { key: string; label: string; dates: string[] }[] = [];
    for (const d of availableDates) {
      const label = format(parseISO(d), "MMMM yyyy", { locale: ptBR });
      const key = d.slice(0, 7);
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.dates.push(d);
      else groups.push({ key, label, dates: [d] });
    }
    return groups;
  }, [availableDates]);

  useEffect(() => {
    if (!selectedDateKey || !stage) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    setSelectedSlot(null);
    api
      .tournamentAvailability(eventKey, selectedDateKey)
      .then(setSlots)
      .catch((e) => {
        setSlots([]);
        setError(e instanceof Error ? e.message : "erro ao carregar horários");
      })
      .finally(() => setSlotsLoading(false));
  }, [selectedDateKey, eventKey, stage]);

  const feeCents = event?.fee_cents ?? bsak.entryFeeCents;
  const pixTx = user?.id || email.trim() || "guest";
  const pix = useMemo(
    () => (stage ? pixCopiaECola(feeCents, `bsak-${stage.uf}-${pixTx}`) : ""),
    [stage, feeCents, pixTx],
  );

  useEffect(() => {
    if (!pix || step !== "pagar") return;
    QRCode.toDataURL(pix, { margin: 1, width: 220, color: { dark: "#111111", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [pix, step]);

  function validateDadosField(key: DadosKey) {
    switch (key) {
      case "fullName":
        return fullName.trim() ? null : "Informe o nome completo.";
      case "callsign":
        return callsign.trim() ? null : "Informe o nome de guerra.";
      case "cpf":
        return cpf.replace(/\D/g, "").length === 11 ? null : "CPF inválido.";
      case "phone":
        return phone.replace(/\D/g, "").length >= 10 ? null : "Telefone inválido.";
      case "email":
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
          ? null
          : "E-mail inválido.";
      case "instagram":
        return instagram.trim() ? null : "Informe o Instagram.";
      case "weight": {
        const w = Number(weight.replace(",", "."));
        return Number.isFinite(w) && w >= 60 ? null : "Peso mínimo: 60 kg.";
      }
      case "password":
        return password.length >= 8 ? null : "Senha com no mínimo 8 caracteres.";
      case "password2":
        return password === password2 ? null : "As senhas não conferem.";
      default:
        return null;
    }
  }

  function validateDados() {
    for (const item of dadosSteps) {
      const err = validateDadosField(item.key);
      if (err) return err;
    }
    return null;
  }

  function advanceDados() {
    if (!currentDados) return;
    const err = validateDadosField(currentDados.key);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (dadosIndex >= dadosSteps.length - 1) {
      goAgenda();
      return;
    }
    setDadosIndex((i) => i + 1);
  }

  function backDados() {
    setError(null);
    if (dadosIndex <= 0) return;
    setDadosIndex((i) => i - 1);
  }

  async function ensureAccount() {
    if (user) return user;
    const mail = email.trim().toLowerCase();
    const base =
      instagram
        .replace(/^@/, "")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "")
        .slice(0, 18) ||
      mail.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) ||
      "piloto";
    let username = base;

    async function loginExisting() {
      const logged = await api.login({ email: mail, password });
      setUser(logged);
      return logged;
    }

    try {
      const created = await api.register({
        email: mail,
        password,
        username,
        display_name: fullName.trim(),
      });
      setUser(created);
      return created;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "erro";
      if (msg === "email_taken") {
        try {
          return await loginExisting();
        } catch {
          throw new Error(
            "Este e-mail já tem conta. Use a senha correta ou entre antes de continuar.",
          );
        }
      }
      if (msg === "username_taken") {
        username = `${base}${Math.floor(100 + Math.random() * 900)}`;
        try {
          const created = await api.register({
            email: mail,
            password,
            username,
            display_name: fullName.trim(),
          });
          setUser(created);
          return created;
        } catch (e2) {
          const msg2 = e2 instanceof Error ? e2.message : "erro";
          if (msg2 === "email_taken") {
            try {
              return await loginExisting();
            } catch {
              throw new Error(
                "Este e-mail já tem conta. Use a senha correta ou entre antes de continuar.",
              );
            }
          }
          throw e2 instanceof Error ? e2 : new Error("Não foi possível criar a conta.");
        }
      }
      throw e instanceof Error ? e : new Error("Não foi possível criar a conta.");
    }
  }

  function goAgenda() {
    const err = validateDados();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep("agenda");
  }

  async function goPagar() {
    if (!selectedDateKey || !selectedSlot) {
      setError("Escolha data e horário da prova.");
      return;
    }
    setBusy(true);
    setError(null);
    setHoldReady(false);
    try {
      await ensureAccount();
      const held = await api.registerTournamentPay(eventKey, {
        method,
        full_name: fullName.trim(),
        callsign: callsign.trim(),
        cpf,
        phone,
        email: email.trim(),
        instagram,
        weight_kg: Number(weight.replace(",", ".")),
        time_slot_id: selectedSlot.id,
      });
      if (held.payment_status === "paid") {
        setPendingReg(held);
        router.push(bsakGridHref(held.id));
        return;
      }
      setPendingReg(held);
      setHoldReady(true);
      setStep("pagar");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao reservar horário.";
      setError(mapPayError(msg));
      if (msg === "slot_taken") setStep("agenda");
      // Stay on agenda unless they need to fix login/password on dados.
      if (msg.includes("já tem conta") || msg.includes("senha correta")) {
        setStep("dados");
      }
    } finally {
      setBusy(false);
    }
  }

  function pickDate(dateKey: string) {
    setError(null);
    setSelectedDateKey(dateKey);
    setSelectedSlot(null);
  }

  async function pay(payload: {
    method: "pix" | "card";
    holder?: string;
    number?: string;
    expiry?: string;
    cvv?: string;
  }) {
    if (!stage || !selectedSlot || !pendingReg) {
      setError("Reserve o horário antes de pagar.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const confirmed = await api.confirmTournamentPay(pendingReg.id, payload);
      if (confirmed.payment_status !== "paid") {
        setError("Pagamento ainda não confirmado. Tente de novo após pagar.");
        setPendingReg(confirmed);
        return;
      }
      setPendingReg(confirmed);
      setDone(true);
      router.push(bsakGridHref(confirmed.id));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha no pagamento.";
      setError(mapPayError(msg));
      if (msg === "slot_taken") {
        setPendingReg(null);
        setHoldReady(false);
        setStep("agenda");
      }
    } finally {
      setBusy(false);
    }
  }

  function mapPayError(msg: string) {
    if (msg === "slot_taken") {
      return "A reserva expirou ou o horário foi ocupado. Escolha outro.";
    }
    if (msg === "weight_too_low") return "Peso mínimo: 60 kg.";
    if (msg === "already_registered") return "Você já está inscrito nesta etapa.";
    return msg;
  }

  if (!stage) {
    return (
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7">
          <h1 className="font-display text-4xl text-white">Etapa não encontrada</h1>
          <Button href="/torneios/bsak#agenda" className="mt-6">
            Ver etapas
          </Button>
        </GlassPanel>
      </GlassShell>
    );
  }

  if (authLoading) {
    return <div className="px-6 py-28 text-center text-silver">Carregando inscrição…</div>;
  }

  if (done && pendingReg?.payment_status === "paid") {
    return (
      <div className="px-6 py-28 text-center text-silver">
        Inscrição confirmada — abrindo seu grid…
      </div>
    );
  }

  return (
    <GlassShell bg={bsak.banner}>
      <div className="mx-auto max-w-3xl pb-16">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-lime">
          Inscrição BSAK · {stage.uf}
        </p>
        <h1 className="mt-2 font-display text-4xl text-white md:text-5xl">{stage.stage}</h1>
        <p className="mt-2 text-sm text-silver">
          Taxa {formatBRL(feeCents / 100)} · turnos de 20 min · 09h às 20h
        </p>

        <ol className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ["dados", "1 · Dados"],
              ["agenda", "2 · Agenda"],
              ["pagar", "3 · Pagamento"],
            ] as const
          ).map(([key, label]) => (
            <li
              key={key}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide ${
                step === key
                  ? "bg-lime text-racing"
                  : "border border-white/15 text-silver"
              }`}
            >
              {label}
            </li>
          ))}
        </ol>

        {step === "dados" && currentDados ? (
          <GlassPanel className="mt-6 !rounded-2xl p-5 md:p-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                Dados do piloto
              </p>
              <p className="text-xs text-silver">
                {dadosIndex + 1} / {dadosSteps.length}
              </p>
            </div>

            <div className="mt-4 flex gap-1.5">
              {dadosSteps.map((item, i) => (
                <div
                  key={item.key}
                  className={`h-1 flex-1 rounded-full ${
                    i <= dadosIndex ? "bg-lime" : "bg-white/15"
                  }`}
                />
              ))}
            </div>

            <form
              className="mt-8"
              onSubmit={(e) => {
                e.preventDefault();
                advanceDados();
              }}
            >
              <h2 className="font-display text-3xl text-white md:text-5xl">
                {currentDados.title}
              </h2>
              {currentDados.hint ? (
                <p className="mt-3 text-sm text-silver">{currentDados.hint}</p>
              ) : null}

              <div className="mt-8 max-w-xl">
                {currentDados.key === "fullName" ? (
                  <input
                    autoFocus
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                    placeholder="Nome e sobrenome"
                    required
                  />
                ) : null}
                {currentDados.key === "callsign" ? (
                  <input
                    autoFocus
                    value={callsign}
                    onChange={(e) => setCallsign(e.target.value)}
                    className={inputClass}
                    placeholder="Ex.: Dotti"
                    required
                  />
                ) : null}
                {currentDados.key === "cpf" ? (
                  <input
                    autoFocus
                    value={cpf}
                    onChange={(e) => setCpf(maskCPF(e.target.value))}
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    className={inputClass}
                    required
                  />
                ) : null}
                {currentDados.key === "phone" ? (
                  <input
                    autoFocus
                    value={phone}
                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                    inputMode="tel"
                    placeholder="(11) 99999-9999"
                    className={inputClass}
                    required
                  />
                ) : null}
                {currentDados.key === "email" ? (
                  <input
                    autoFocus
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="seu@email.com"
                    required
                    disabled={!!user}
                  />
                ) : null}
                {currentDados.key === "instagram" ? (
                  <input
                    autoFocus
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@seuusuario"
                    className={inputClass}
                    required
                  />
                ) : null}
                {currentDados.key === "weight" ? (
                  <input
                    autoFocus
                    value={weight}
                    onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ""))}
                    inputMode="decimal"
                    placeholder="60"
                    className={inputClass}
                    required
                  />
                ) : null}
                {currentDados.key === "password" ? (
                  <input
                    autoFocus
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    required
                    autoComplete="current-password"
                  />
                ) : null}
                {currentDados.key === "password2" ? (
                  <input
                    autoFocus
                    type="password"
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    className={inputClass}
                    required
                    autoComplete="current-password"
                  />
                ) : null}
              </div>

              {needsAccount && currentDados.key === "email" ? (
                <p className="mt-4 text-sm text-silver">
                  Já tem conta?{" "}
                  <a
                    href={`/entrar?next=${encodeURIComponent(nextPath)}`}
                    className="font-semibold text-lime hover:brightness-110"
                  >
                    Entrar
                  </a>{" "}
                  e continue a inscrição.
                </p>
              ) : null}

              <div className="mt-10 flex flex-wrap gap-3">
                <Button type="submit">
                  {dadosIndex >= dadosSteps.length - 1
                    ? "Continuar · escolher horário"
                    : "Próximo"}
                </Button>
                {dadosIndex > 0 ? (
                  <Button type="button" variant="ghost" onClick={backDados}>
                    Voltar
                  </Button>
                ) : (
                  <Button href={bsakStageHref(stage.uf)} variant="ghost">
                    Voltar
                  </Button>
                )}
              </div>
            </form>
          </GlassPanel>
        ) : null}

        {step === "agenda" ? (
          <div className="mt-6 space-y-4">
            <GlassPanel className="!rounded-2xl p-5 md:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
                    Etapa {stage.uf}
                  </p>
                  <h2 className="mt-1 font-display text-3xl text-white md:text-4xl">
                    Escolha o dia
                  </h2>
                  <p className="mt-2 text-sm text-silver">
                    Apenas os dias oficiais de {stage.stage}: {stage.datesShort}.
                  </p>
                </div>
                <p className="rounded-full border border-white/15 px-3 py-1 text-xs text-silver">
                  {availableDates.length} dias disponíveis
                </p>
              </div>

              {availableDates.length === 0 ? (
                <p className="mt-8 text-sm text-silver">Carregando datas da etapa…</p>
              ) : (
                <div className="mt-6 space-y-6">
                  {datesByMonth.map((group) => (
                    <div key={group.key}>
                      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                        {group.dates.map((dateKey) => {
                          const active = selectedDateKey === dateKey;
                          const day = parseISO(dateKey);
                          return (
                            <button
                              key={dateKey}
                              type="button"
                              onClick={() => pickDate(dateKey)}
                              className={`rounded-2xl border px-3 py-4 text-left transition ${
                                active
                                  ? "border-lime bg-lime text-racing shadow-[0_0_24px_rgba(199,240,0,0.25)]"
                                  : "border-white/12 bg-black/35 text-white hover:border-lime/50 hover:bg-white/5"
                              }`}
                            >
                              <p
                                className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${
                                  active ? "text-racing/70" : "text-silver"
                                }`}
                              >
                                {format(day, "EEEE", { locale: ptBR })}
                              </p>
                              <p className="mt-1 font-display text-2xl uppercase tracking-wide">
                                {format(day, "dd MMM", { locale: ptBR })}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassPanel>

            <GlassPanel className="!rounded-2xl p-5 md:p-7">
              <h2 className="font-display text-3xl text-white md:text-4xl">Horário</h2>
              <p className="mt-2 text-sm text-silver">
                Kartódromo 09h–20h · cada turno dura 20 minutos. Ocupados não aparecem.
              </p>

              {!selectedDateKey ? (
                <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-black/20 px-4 py-8 text-center text-sm text-silver">
                  Toque em um dia acima para ver os horários livres.
                </div>
              ) : slotsLoading ? (
                <p className="mt-8 text-sm text-silver">Carregando horários de {selectedDateKey}…</p>
              ) : slots.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 px-4 py-8 text-center text-sm text-silver">
                  Sem horários livres neste dia. Escolha outra data.
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {slots.map((slot) => {
                    const active = selectedSlot?.id === slot.id;
                    const range = formatSlotRange(slot.starts_at, slot.ends_at);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setError(null);
                          setSelectedSlot(slot);
                        }}
                        className={`rounded-2xl border px-2 py-3 text-center transition ${
                          active
                            ? "border-lime bg-lime text-racing"
                            : "border-white/12 bg-black/35 text-white hover:border-lime/50"
                        }`}
                      >
                        <p className="font-display text-xl">{slot.label}</p>
                        <p className={`text-[10px] ${active ? "text-racing/70" : "text-silver"}`}>
                          {range}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedDateKey && selectedSlot ? (
                <div className="mt-6 rounded-2xl border border-lime/35 bg-lime/10 p-4 md:flex md:items-center md:justify-between md:gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-lime">
                      Sua reserva
                    </p>
                    <p className="mt-1 font-display text-2xl text-white">
                      {format(parseISO(selectedDateKey), "EEEE, dd MMM yyyy", { locale: ptBR })}
                    </p>
                    <p className="text-lime">
                      {formatSlotRange(selectedSlot.starts_at, selectedSlot.ends_at)}
                    </p>
                  </div>
                  <Button
                    onClick={() => void goPagar()}
                    disabled={busy}
                    className="mt-4 md:mt-0"
                  >
                    {busy
                      ? "Reservando horário…"
                      : `Continuar · pagar ${formatBRL(feeCents / 100)}`}
                  </Button>
                </div>
              ) : (
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button onClick={goPagar} disabled>
                    Continuar · pagar {formatBRL(feeCents / 100)}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setDadosIndex(Math.max(0, dadosSteps.length - 1));
                      setStep("dados");
                    }}
                  >
                    Voltar
                  </Button>
                </div>
              )}

              {selectedDateKey && selectedSlot ? (
                <Button
                  variant="ghost"
                  className="mt-3"
                  onClick={() => {
                    setDadosIndex(Math.max(0, dadosSteps.length - 1));
                    setStep("dados");
                  }}
                >
                  Voltar
                </Button>
              ) : null}
            </GlassPanel>
          </div>
        ) : null}

        {step === "pagar" ? (
          <div className="mt-6 space-y-4">
            <GlassPanel className="!rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 md:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-amber-300">
                Aguardando pagamento
              </p>
              <p className="mt-2 text-sm text-silver">
                Horário reservado por 20 minutos. A inscrição só é confirmada depois do pagamento.
                {holdReady && pendingReg ? " Finalize abaixo para entrar no grid." : null}
              </p>
            </GlassPanel>

            <GlassPanel className="!rounded-2xl p-5 md:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
                Resumo
              </p>
              <p className="mt-2 font-display text-3xl text-white">{callsign || fullName}</p>
              <p className="mt-1 text-sm text-silver">
                {fullName} · {stage.stage} ·{" "}
                {selectedDateKey &&
                  format(parseISO(selectedDateKey), "dd/MM/yyyy")}{" "}
                · {selectedSlot?.label} · {weight} kg · @{instagram.replace(/^@/, "")}
              </p>
              <p className="mt-4 font-display text-4xl text-lime">{formatBRL(feeCents / 100)}</p>
            </GlassPanel>

            <div className="flex gap-2">
              {(["pix", "card"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMethod(item);
                    setError(null);
                  }}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    method === item
                      ? "bg-lime/20 font-semibold text-lime"
                      : "border border-white/15 text-silver hover:text-white"
                  }`}
                >
                  {item === "pix" ? "Pix" : "Cartão"}
                </button>
              ))}
            </div>

            {method === "pix" ? (
              <GlassPanel className="!rounded-2xl p-5 md:p-6">
                <p className="text-sm text-silver">
                  Escaneie o QR ou copie o Pix. Só depois de pagar clique em confirmar — sem
                  pagamento a inscrição não entra no grid.
                </p>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QR Code Pix" className="mx-auto mt-5 rounded-xl bg-white p-3" />
                ) : null}
                <div className="mt-4 break-all rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs text-silver">
                  {pix}
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    variant="ghost"
                    disabled={!pix}
                    onClick={async () => {
                      await navigator.clipboard.writeText(pix);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? "Copiado" : "Copiar Pix"}
                  </Button>
                  <Button
                    disabled={busy || !pendingReg}
                    onClick={() => void pay({ method: "pix" })}
                  >
                    {busy ? "Confirmando pagamento…" : "Já paguei · confirmar inscrição"}
                  </Button>
                </div>
              </GlassPanel>
            ) : (
              <GlassPanel className="!rounded-2xl p-5 md:p-6">
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    void pay({ method: "card", holder, number, expiry, cvv });
                  }}
                  className="space-y-4"
                >
                  <Field label="Nome no cartão">
                    <input
                      required
                      value={holder}
                      onChange={(e) => setHolder(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Número">
                    <input
                      required
                      inputMode="numeric"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      placeholder="4111 1111 1111 1111"
                      className={inputClass}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Validade">
                      <input
                        required
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="MM/AA"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="CVV">
                      <input
                        required
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                  <Button type="submit" disabled={busy || !pendingReg} className="w-full">
                    {busy
                      ? "Confirmando pagamento…"
                      : `Pagar ${formatBRL(feeCents / 100)} e confirmar inscrição`}
                  </Button>
                </form>
              </GlassPanel>
            )}

            <Button variant="ghost" onClick={() => setStep("agenda")}>
              Voltar à agenda
            </Button>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}
      </div>
    </GlassShell>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-white outline-none focus:border-lime";

function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block text-sm text-silver ${className || ""}`}>
      {label}
      {hint ? <span className="ml-2 text-xs text-silver/70">{hint}</span> : null}
      {children}
    </label>
  );
}

function maskCPF(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) {
    return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }
  return d.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}
