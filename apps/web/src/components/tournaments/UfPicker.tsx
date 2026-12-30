"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import {
  bsak,
  bsakInscreverHref,
  formatBRL,
  getBsakStageByUf,
  isSeasonOpen,
  isStageOpen,
} from "@/lib/bsak";

/** Primeiro passo da inscrição: estado + um botão. */
export function UfPicker({ value, onChange }: { value: string; onChange: (uf: string) => void }) {
  const router = useRouter();
  const [missing, setMissing] = useState(false);
  const stage = getBsakStageByUf(value);
  const open = stage ? isStageOpen(stage) : isSeasonOpen();

  return (
    <form
      className="w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value) return setMissing(true);
        router.push(bsakInscreverHref(value));
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="Seu estado"
          aria-invalid={missing}
          value={value}
          onChange={(e) => {
            setMissing(false);
            onChange(e.target.value);
            trackEvent("select_stage", { uf: e.target.value, location: "hero" });
          }}
          className="min-h-[3rem] flex-1 rounded-full border border-white/25 bg-racing/90 px-5 text-base text-white outline-none focus:border-lime"
        >
          <option value="">Onde você corre?</option>
          {bsak.classificatorias.map((row) => (
            <option key={row.uf} value={row.uf}>
              {row.stage}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="lime-gradient-btn min-h-[3rem] rounded-full px-6 text-sm font-semibold"
        >
          {open ? `Inscrever-me · ${formatBRL(bsak.entryFeeReais)}` : "Entrar na lista de espera"}
        </button>
      </div>
      {missing ? <p className="mt-2 text-sm text-red-300">Escolha seu estado para continuar.</p> : null}
    </form>
  );
}
