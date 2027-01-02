"use client";

import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api, type TournamentRegistration } from "@/lib/api";
import { trackBeginCheckout, trackEvent } from "@/lib/analytics";
import { friendlyError } from "@/lib/errors";
import { getSource } from "@/lib/source";
import { digitsOnly, maskCPF, maskPhone, validCPF } from "@/lib/pilot";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import {
  bsak,
  bsakAmateurOnly,
  bsakEventSlug,
  bsakGridHref,
  bsakInscreverHref,
  formatBRL,
  getBsakStageByUf,
  isSeasonOpen,
  isStageOpen,
} from "@/lib/bsak";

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
  const { user, setUser } = useAuth();

  const [uf, setUf] = useState(getBsakStageByUf(search.get("uf") || "")?.uf || "");
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [amateurOk, setAmateurOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    search.get("payment") === "failure"
      ? "O pagamento não foi concluído e sua vaga não está confirmada. Você pode tentar de novo."
      : null,
  );
  const [joined, setJoined] = useState(false);
  const [mockReg, setMockReg] = useState<TournamentRegistration | null>(null);
  const started = useRef(false);

  const stage = getBsakStageByUf(uf);
  const open = stage ? isStageOpen(stage) : isSeasonOpen();
  const fee = formatBRL(bsak.entryFeeReais);

  useEffect(() => {
    if (!user) return;
    setFullName((v) => v || user.display_name || "");
    setCpf((v) => v || (user.cpf ? maskCPF(user.cpf) : ""));
    setPhone((v) => v || (user.phone ? maskPhone(user.phone) : ""));
  }, [user]);

  function onFormChange() {
    setError(null);
    if (started.current) return;
    started.current = true;
    trackEvent("form_start", { form: open ? "bsak_checkout" : "bsak_waitlist", uf });
  }

  function validate() {
    if (!stage) return "Escolha seu estado.";
    if (fullName.trim().length < 2) return "Informe seu nome.";
    if (!validCPF(cpf)) return "Informe um CPF válido.";
    if (digitsOnly(phone).length < 10) return "Informe um telefone com DDD.";
    if (!amateurOk) return "Confirme que você é piloto amador. Federado não pode se inscrever.";
    return null;
  }

  async function ensureAccount() {
    if (user) return true;
    const created = await api.register({
      full_name: fullName.trim(),
      cpf,
      phone,
    });
    setUser(created);
    trackEvent("sign_up", { method: "cpf", item_id: "bsak" });
    return true;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = validate();
    if (invalid || !stage) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError(null);
    const lead = {
      full_name: fullName.trim(),
      phone,
      cpf,
      source: getSource(),
    };
    try {
      if (!open) {
        await api.joinTournamentWaitlist({ uf: stage.uf, ...lead });
        trackEvent("generate_lead", { form: "bsak_waitlist", uf: stage.uf });
        setJoined(true);
        return;
      }
      if (!(await ensureAccount())) return;
      const held = await api.registerTournamentPay(bsakEventSlug(stage.uf), lead);
      trackBeginCheckout({
        item_id: "bsak",
        item_name: "Inscrição BSAK",
        value: held.fee_cents / 100,
      });
      if (held.checkout_url) {
        window.location.assign(held.checkout_url);
        return;
      }
      if (held.mock_payment) setMockReg(held);
      else setError(friendlyError(new Error("payments_unavailable")));
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  if (joined && stage) {
    return (
      <div className="mx-auto flex min-h-[100svh] max-w-lg flex-col justify-center px-4 pb-8 pt-[5.5rem]">
        <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-center">
          <h1 className="font-display text-4xl uppercase text-white">Você está na lista</h1>
          <p className="mt-3 text-silver">
            Avisaremos no telefone quando a próxima temporada em {stage.stage} tiver data. Sem custo
            e sem garantia de vaga.
          </p>
          <Button href="/" variant="ghost" className="mt-6">
            Voltar ao início
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100svh] max-w-lg flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[5.25rem]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-lime">
        BSAK {bsak.season} · {stage ? stage.stage : "kart amador"}
      </p>
      <h1 className="mt-1 font-display text-3xl uppercase leading-none text-white">
        {open ? "Sua inscrição" : "Lista de espera"}
      </h1>
      <p className="mt-2 text-sm text-silver">
        {open ? `${fee} · Pix ou cartão. Nome, CPF e telefone.` : "Nome, CPF e telefone. Sem custo."}
      </p>
      <p className="mt-1 text-sm font-medium text-lime">{bsakAmateurOnly}</p>

      <form onSubmit={onSubmit} onChange={onFormChange} noValidate className="mt-4 flex flex-1 flex-col">
        <div className="space-y-3">
          <label className="block text-sm text-silver">
            Estado
            <select
              value={uf}
              onChange={(e) => {
                setUf(e.target.value);
                setError(null);
                trackEvent("select_stage", { uf: e.target.value, location: "form" });
                router.replace(bsakInscreverHref(e.target.value), { scroll: false });
              }}
              className={inputClass}
            >
              <option value="" disabled>
                Escolha seu estado
              </option>
              {bsak.classificatorias.map((row) => (
                <option key={row.uf} value={row.uf}>
                  {row.stage}
                  {isStageOpen(row) ? ` · ${row.datesShort}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-silver">
            Nome completo
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
              autoComplete="name"
            />
          </label>
          <label className="block text-sm text-silver">
            CPF
            <input
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              className={inputClass}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
            />
          </label>
          <label className="block text-sm text-silver">
            Telefone
            <input
              value={phone}
              onChange={(e) => setPhone(maskPhone(e.target.value))}
              className={inputClass}
              type="tel"
              inputMode="tel"
              placeholder="(11) 99999-9999"
              autoComplete="tel-national"
            />
          </label>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-400">
            {error}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <label className="mb-3 flex items-start gap-3 text-sm text-silver">
            <input
              type="checkbox"
              checked={amateurOk}
              onChange={(e) => {
                setAmateurOk(e.target.checked);
                setError(null);
              }}
              className="mt-1 h-4 w-4 accent-lime"
            />
            <span>Confirmo que sou piloto amador e não sou federado.</span>
          </label>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Aguarde…" : open ? `Ir para o pagamento · ${fee}` : "Entrar na lista de espera"}
          </Button>
          <p className="mt-2 text-center text-[11px] text-silver">
            Peso mínimo 60 kg.{" "}
            <Link href="/privacidade" className="underline hover:text-lime">
              Privacidade
            </Link>
          </p>
        </div>
      </form>

      {mockReg ? (
        <div className="mt-4 rounded-2xl border border-amber-300/40 bg-black/40 p-4">
          <p className="text-sm text-amber-200">Ambiente de teste: nenhum valor é cobrado.</p>
          <Button
            className="mt-3 w-full"
            onClick={() =>
              api
                .confirmTournamentPay(mockReg.id)
                .then(() => router.push(`${bsakGridHref(mockReg.id)}?payment=success`))
                .catch((e) => setError(friendlyError(e)))
            }
          >
            Simular pagamento
          </Button>
        </div>
      ) : null}
    </div>
  );
}

const inputClass =
  "mt-1 w-full rounded-2xl border border-white/15 bg-racing/90 px-4 py-3 text-base text-white outline-none focus:border-lime";
