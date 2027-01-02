"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { api, type TournamentRegistration, type TournamentTimeSlot } from "@/lib/api";
import { friendlyError } from "@/lib/errors";
import {
  bsakEventSlug,
  formatSlotRange,
  getBsakStageByUf,
} from "@/lib/bsak";

type Props = {
  reg: TournamentRegistration;
  onDone: (next: TournamentRegistration) => void;
};

export function CompleteProfilePanel({ reg, onDone }: Props) {
  const stage = getBsakStageByUf(reg.event_uf || "");
  const eventKey = reg.event_slug || bsakEventSlug(reg.event_uf || "xx");
  const [weightOk, setWeightOk] = useState(false);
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

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!weightOk) {
      setError("Confirme o peso mínimo de 60 kg.");
      return;
    }
    if (!slot) {
      setError("Escolha dia e horário.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await api.completeTournamentProfile(reg.id, {
        weight_kg: 60,
        time_slot_id: slot.id,
      });
      onDone(updated);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassPanel className="!rounded-2xl border border-lime/35 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">
        Último passo
      </p>
      <h2 className="mt-2 font-display text-3xl text-white">Escolha seu turno</h2>
      <p className="mt-2 text-sm text-silver">
        Pagamento confirmado. Sem horário, você ainda não está no grid.
      </p>

      <form className="mt-5" onSubmit={submit}>
        <div className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDateKey(d)}
              className={`rounded-full px-3 py-2 text-xs font-semibold uppercase ${
                dateKey === d ? "bg-lime text-racing" : "border border-white/15 text-silver"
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
          <div className="mt-4 grid max-h-[38svh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
            {slots.map((s) => {
              const active = slot?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlot(s)}
                  className={`rounded-2xl border px-2 py-3 text-center ${
                    active ? "border-lime bg-lime text-racing" : "border-white/12 bg-black/35 text-white"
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

        <label className="mt-4 flex items-start gap-3 text-sm text-silver">
          <input
            type="checkbox"
            checked={weightOk}
            onChange={(e) => setWeightOk(e.target.checked)}
            className="mt-1 h-4 w-4 accent-lime"
          />
          <span>Confirmo que tenho peso corporal mínimo de 60 kg.</span>
        </label>

        {error ? <p className="mt-3 text-sm text-red-400">{error}</p> : null}

        <Button type="submit" disabled={busy} className="mt-4 w-full">
          {busy ? "Salvando…" : "Confirmar horário"}
        </Button>
      </form>
    </GlassPanel>
  );
}
