"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { api, type TournamentRegistration, type TournamentTimeSlot } from "@/lib/api";
import {
  bsakEventSlug,
  formatSlotRange,
  getBsakStageByUf,
} from "@/lib/bsak";

type Props = {
  reg: TournamentRegistration;
  onDone: (next: TournamentRegistration) => void;
};

type MiniStep = "callsign" | "cpf" | "instagram" | "weight" | "agenda";

const STEPS: MiniStep[] = ["callsign", "cpf", "instagram", "weight", "agenda"];

export function CompleteProfilePanel({ reg, onDone }: Props) {
  const stage = getBsakStageByUf(reg.event_uf || "");
  const eventKey = reg.event_slug || bsakEventSlug(reg.event_uf || "xx");
  const [step, setStep] = useState<MiniStep>("callsign");
  const [callsign, setCallsign] = useState(reg.callsign || "");
  const [cpf, setCpf] = useState(reg.cpf || "");
  const [instagram, setInstagram] = useState(reg.instagram || "");
  const [weight, setWeight] = useState(reg.weight_kg != null ? String(reg.weight_kg) : "");
  const [dateKey, setDateKey] = useState("");
  const [slots, setSlots] = useState<TournamentTimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slot, setSlot] = useState<TournamentTimeSlot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dates = useMemo(() => {
    const fromStage = stage?.sessionDates ? [...stage.sessionDates] : [];
    return [...new Set(fromStage)].sort();
  }, [stage]);

  useEffect(() => {
    if (!dateKey) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    setSlot(null);
    api
      .tournamentAvailability(eventKey, dateKey)
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [dateKey, eventKey]);

  const idx = STEPS.indexOf(step);

  function validateCurrent() {
    if (step === "callsign") return callsign.trim() ? null : "Informe o nome de guerra.";
    if (step === "cpf") return cpf.replace(/\D/g, "").length === 11 ? null : "CPF inválido.";
    if (step === "instagram") return instagram.trim() ? null : "Informe o Instagram.";
    if (step === "weight") {
      const w = Number(weight.replace(",", "."));
      return Number.isFinite(w) && w >= 60 ? null : "Peso mínimo: 60 kg.";
    }
    if (step === "agenda") {
      if (!dateKey || !slot) return "Escolha dia e horário.";
    }
    return null;
  }

  async function submit() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.completeTournamentProfile(reg.id, {
        callsign: callsign.trim(),
        cpf,
        instagram,
        weight_kg: Number(weight.replace(",", ".")),
        time_slot_id: slot.id,
      });
      onDone(updated);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "erro";
      setError(
        msg === "slot_taken"
          ? "Horário ocupado. Escolha outro."
          : msg === "weight_too_low"
            ? "Peso mínimo: 60 kg."
            : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  function next(e?: FormEvent) {
    e?.preventDefault();
    const err = validateCurrent();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (step === "agenda") {
      void submit();
      return;
    }
    setStep(STEPS[idx + 1]);
  }

  return (
    <GlassPanel className="!rounded-2xl border border-lime/35 p-5 md:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">
        Passo 2 de 2 · complete agora
      </p>
      <h2 className="mt-2 font-display text-3xl text-white">Escolha seu turno</h2>
      <p className="mt-2 text-sm text-silver">
        Pagamento confirmado. Sem horário, você ainda não está no grid da classificatória.
      </p>
      <p className="mt-3 rounded-xl border border-lime/30 bg-lime/10 px-3 py-2 text-xs text-lime">
        Leva pouco tempo · nome de guerra + dados + horário da prova
      </p>

      <div className="mt-4 flex gap-1.5">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full ${i <= idx ? "bg-lime" : "bg-white/15"}`}
          />
        ))}
      </div>

      <form className="mt-6" onSubmit={next}>
        {step === "callsign" ? (
          <>
            <h3 className="font-display text-2xl text-white">Nome de guerra</h3>
            <input
              autoFocus
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              className={inputClass}
              placeholder="Ex.: Dotti"
              required
            />
          </>
        ) : null}
        {step === "cpf" ? (
          <>
            <h3 className="font-display text-2xl text-white">CPF</h3>
            <input
              autoFocus
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              className={inputClass}
              inputMode="numeric"
              placeholder="000.000.000-00"
              required
            />
          </>
        ) : null}
        {step === "instagram" ? (
          <>
            <h3 className="font-display text-2xl text-white">Instagram</h3>
            <input
              autoFocus
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className={inputClass}
              placeholder="@seuusuario"
              required
            />
          </>
        ) : null}
        {step === "weight" ? (
          <>
            <h3 className="font-display text-2xl text-white">Peso corporal (kg)</h3>
            <p className="mt-1 text-sm text-silver">Mínimo 60 kg</p>
            <input
              autoFocus
              value={weight}
              onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ""))}
              className={inputClass}
              inputMode="decimal"
              placeholder="60"
              required
            />
          </>
        ) : null}
        {step === "agenda" ? (
          <>
            <h3 className="font-display text-2xl text-white">Escolha o turno</h3>
            <p className="mt-1 text-sm text-silver">Time attack · 2 voltas · 09h às 20h</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {dates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDateKey(d)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold uppercase ${
                    dateKey === d
                      ? "bg-lime text-racing"
                      : "border border-white/15 text-silver"
                  }`}
                >
                  {format(parseISO(d), "dd MMM", { locale: ptBR })}
                </button>
              ))}
            </div>
            {!dateKey ? (
              <p className="mt-4 text-sm text-silver">Toque em um dia.</p>
            ) : slotsLoading ? (
              <p className="mt-4 text-sm text-silver">Carregando horários…</p>
            ) : slots.length === 0 ? (
              <p className="mt-4 text-sm text-silver">Sem horários neste dia.</p>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((s) => {
                  const active = slot?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlot(s)}
                      className={`rounded-2xl border px-2 py-3 text-center ${
                        active
                          ? "border-lime bg-lime text-racing"
                          : "border-white/12 bg-black/35 text-white"
                      }`}
                    >
                      <p className="font-display text-lg">{s.label}</p>
                      <p className={`text-[10px] ${active ? "text-racing/70" : "text-silver"}`}>
                        {formatSlotRange(s.starts_at, s.ends_at)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : null}

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}

        <div className="mt-6 flex flex-col gap-3">
          <Button type="submit" disabled={busy} className="w-full">
            {busy
              ? "Salvando…"
              : step === "agenda"
                ? "Confirmar turno e dados"
                : "Próximo"}
          </Button>
          {idx > 0 ? (
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => {
                setError(null);
                setStep(STEPS[idx - 1]);
              }}
            >
              Voltar
            </Button>
          ) : null}
          {reg.phone ? (
            <a
              href={`https://wa.me/55${reg.phone.replace(/\D/g, "").replace(/^55/, "")}?text=${encodeURIComponent(
                `BSAK ${reg.event_uf}: preciso escolher meu horário (time attack de 2 voltas). Link: ${typeof window !== "undefined" ? window.location.href : ""}`,
              )}`}
              className="text-center text-xs text-silver hover:text-lime"
              target="_blank"
              rel="noreferrer"
            >
              Mandar lembrete no meu WhatsApp
            </a>
          ) : null}
        </div>
      </form>
    </GlassPanel>
  );
}

const inputClass =
  "mt-3 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3.5 text-base text-white outline-none focus:border-lime";

function maskCPF(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}
