"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { api } from "@/lib/api";
import { pixCopiaECola } from "@/lib/pix";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import {
  bsak,
  bsakEventSlug,
  bsakStageHref,
  formatBRL,
  getBsakStageByUf,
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
  const uf = (search.get("uf") || "").toUpperCase();
  const stage = getBsakStageByUf(uf);
  const { user, loading: authLoading } = useAuth();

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

  const nextPath = `/torneios/bsak/inscrever?uf=${uf}`;

  useEffect(() => {
    if (authLoading) return;
    if (!stage) return;
    if (!user) {
      router.replace(`/entrar?next=${encodeURIComponent(nextPath)}`);
    }
  }, [authLoading, user, stage, router, nextPath]);

  const feeCents = bsak.entryFeeCents;
  const pix = useMemo(
    () => (stage && user ? pixCopiaECola(feeCents, `bsak-${stage.uf}-${user.id}`) : ""),
    [stage, feeCents, user],
  );

  useEffect(() => {
    if (!pix) return;
    QRCode.toDataURL(pix, { margin: 1, width: 220, color: { dark: "#111111", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [pix]);

  async function confirmPix() {
    if (!stage) return;
    setBusy(true);
    setError(null);
    try {
      await api.registerTournamentPay(bsakEventSlug(stage.uf), { method: "pix" });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível confirmar o Pix.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmCard(e: FormEvent) {
    e.preventDefault();
    if (!stage) return;
    setBusy(true);
    setError(null);
    try {
      await api.registerTournamentPay(bsakEventSlug(stage.uf), {
        method: "card",
        holder,
        number,
        expiry,
        cvv,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível pagar com cartão.");
    } finally {
      setBusy(false);
    }
  }

  if (!stage) {
    return (
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7">
          <h1 className="font-display text-4xl text-white">Etapa não encontrada</h1>
          <p className="mt-3 text-silver">Escolha um estado válido na agenda BSAK.</p>
          <Button href="/torneios/bsak#agenda" className="mt-6">
            Ver etapas
          </Button>
        </GlassPanel>
      </GlassShell>
    );
  }

  if (authLoading || !user) {
    return <div className="px-6 py-28 text-center text-silver">Carregando inscrição…</div>;
  }

  if (done) {
    return (
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
            Inscrição confirmada
          </p>
          <h1 className="mt-2 font-display text-4xl text-white">Você está no grid</h1>
          <p className="mt-3 text-silver">
            {stage.stage} ({stage.uf}) · {stage.dates}
          </p>
          <p className="mt-2 font-display text-3xl text-lime">{formatBRL(bsak.entryFeeReais)}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button href="/app">Minha inscrição</Button>
            <Button href={bsakStageHref(stage.uf)} variant="ghost">
              Ver etapa
            </Button>
          </div>
        </GlassPanel>
      </GlassShell>
    );
  }

  return (
    <GlassShell bg={bsak.banner}>
      <div className="mx-auto max-w-3xl pb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-lime">
          Inscrição BSAK
        </p>
        <h1 className="mt-2 font-display text-4xl text-white md:text-5xl">
          Pagar inscrição
        </h1>
        <p className="mt-3 max-w-xl text-sm text-silver md:text-base">
          Confirme o pagamento da taxa da etapa estadual para garantir sua inscrição.
        </p>

        <GlassPanel className="mt-8 !rounded-2xl p-5 md:p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
            {stage.uf}
          </p>
          <p className="mt-1 font-display text-3xl text-white">{stage.stage}</p>
          <p className="mt-2 text-sm text-silver">{stage.dates}</p>
          <p className="mt-4 font-display text-4xl text-lime">{formatBRL(bsak.entryFeeReais)}</p>
          <p className="mt-1 text-xs text-silver">Taxa de inscrição desta etapa</p>
        </GlassPanel>

        <div className="mt-6 flex gap-2">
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
          <GlassPanel className="mt-6 !rounded-2xl p-5 md:p-6">
            <p className="text-sm text-silver">
              Escaneie o QR ou copie o código Pix. Depois confirme o pagamento.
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
              <Button disabled={busy} onClick={() => void confirmPix()}>
                {busy ? "Confirmando…" : "Já paguei · confirmar"}
              </Button>
            </div>
          </GlassPanel>
        ) : (
          <GlassPanel className="mt-6 !rounded-2xl p-5 md:p-6">
            <form onSubmit={confirmCard} className="space-y-4">
              <label className="block text-sm text-silver">
                Nome no cartão
                <input
                  required
                  value={holder}
                  onChange={(e) => setHolder(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-white outline-none focus:border-lime"
                />
              </label>
              <label className="block text-sm text-silver">
                Número
                <input
                  required
                  inputMode="numeric"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="4111 1111 1111 1111"
                  className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-white outline-none focus:border-lime"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm text-silver">
                  Validade
                  <input
                    required
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/AA"
                    className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-white outline-none focus:border-lime"
                  />
                </label>
                <label className="block text-sm text-silver">
                  CVV
                  <input
                    required
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-white outline-none focus:border-lime"
                  />
                </label>
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Processando…" : `Pagar ${formatBRL(bsak.entryFeeReais)} e inscrever`}
              </Button>
            </form>
          </GlassPanel>
        )}

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}

        <Button href={bsakStageHref(stage.uf)} variant="ghost" className="mt-6">
          Voltar sem pagar
        </Button>
      </div>
    </GlassShell>
  );
}
