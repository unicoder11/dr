"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  api,
  type TournamentEvent,
  type TournamentRegistration,
} from "@/lib/api";
import { trackBeginCheckout, trackEvent, trackPurchase } from "@/lib/analytics";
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
  bsakUfs,
  formatBRL,
  getBsakStageByUf,
} from "@/lib/bsak";

type Step = "uf" | "lead" | "pagar";
type LeadKey = "fullName" | "phone" | "email";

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
  const ufParam = (search.get("uf") || "").toUpperCase();
  const stageFromParam = getBsakStageByUf(ufParam);
  const { user, loading: authLoading, setUser } = useAuth();

  const [step, setStep] = useState<Step>(stageFromParam ? "lead" : "uf");
  const [uf, setUf] = useState(stageFromParam?.uf || "");
  const stage = getBsakStageByUf(uf);
  const [leadIndex, setLeadIndex] = useState(0);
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
  const [pendingReg, setPendingReg] = useState<TournamentRegistration | null>(null);
  const [done, setDone] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [password, setPassword] = useState("");

  const eventKey = bsakEventSlug(uf || "xx");
  const nextPath = `/torneios/bsak/inscrever?uf=${uf}`;

  const leadSteps: { key: LeadKey; title: string; hint?: string }[] = [
    { key: "fullName", title: "Qual é o seu nome?" },
    { key: "phone", title: "Seu WhatsApp", hint: "Para avisos da prova" },
    { key: "email", title: "Seu e-mail", hint: "Usamos para confirmar a inscrição" },
  ];
  const currentLead = leadSteps[Math.min(leadIndex, leadSteps.length - 1)];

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

  function validateLead(key: LeadKey) {
    if (key === "fullName") return fullName.trim() ? null : "Informe seu nome.";
    if (key === "phone") {
      return phone.replace(/\D/g, "").length >= 10 ? null : "Telefone inválido.";
    }
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : "E-mail inválido.";
  }

  function randomPassword() {
    const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#";
    let out = "";
    for (let i = 0; i < 14; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  async function ensureAccount() {
    if (user) return user;
    const mail = email.trim().toLowerCase();
    const base =
      mail.split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) || "piloto";
    const password = randomPassword();
    try {
      const created = await api.register({
        email: mail,
        password,
        username: base,
        display_name: fullName.trim(),
      });
      setUser(created);
      trackEvent("sign_up", { method: "email", item_id: "bsak" });
      return created;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "erro";
      if (msg === "username_taken") {
        const created = await api.register({
          email: mail,
          password,
          username: `${base}${Math.floor(100 + Math.random() * 900)}`,
          display_name: fullName.trim(),
        });
        setUser(created);
        trackEvent("sign_up", { method: "email", item_id: "bsak" });
        return created;
      }
      if (msg === "email_taken") {
        setNeedLogin(true);
        throw new Error("EMAIL_TAKEN");
      }
      throw e instanceof Error ? e : new Error("Não foi possível criar a conta.");
    }
  }

  async function loginAndContinue() {
    if (!password.trim()) {
      setError("Informe sua senha.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const logged = await api.login({
        email: email.trim().toLowerCase(),
        password,
      });
      setUser(logged);
      setNeedLogin(false);
      const held = await api.registerTournamentPay(eventKey, {
        method,
        full_name: fullName.trim() || logged.display_name,
        phone,
        email: email.trim(),
      });
      setPendingReg(held);
      trackBeginCheckout({
        item_id: "bsak",
        item_name: "Inscrição BSAK",
        value: bsak.entryFeeReais,
      });
      setStep("pagar");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  function advanceLead() {
    if (!currentLead) return;
    const err = validateLead(currentLead.key);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (leadIndex >= leadSteps.length - 1) {
      void startCheckout();
      return;
    }
    setLeadIndex((i) => i + 1);
  }

  async function startCheckout() {
    if (!stage) return;
    for (const item of leadSteps) {
      const err = validateLead(item.key);
      if (err) {
        setError(err);
        setLeadIndex(leadSteps.findIndex((s) => s.key === item.key));
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      await ensureAccount();
      const held = await api.registerTournamentPay(eventKey, {
        method,
        full_name: fullName.trim(),
        phone,
        email: email.trim(),
      });
      setPendingReg(held);
      trackBeginCheckout({
        item_id: "bsak",
        item_name: "Inscrição BSAK",
        value: bsak.entryFeeReais,
      });
      setStep("pagar");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao iniciar pagamento.";
      if (msg === "EMAIL_TAKEN") {
        setStep("lead");
        setLeadIndex(leadSteps.length - 1);
        setError("Este e-mail já tem conta. Entre abaixo para continuar.");
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function pay(payload: {
    method: "pix" | "card";
    holder?: string;
    number?: string;
    expiry?: string;
    cvv?: string;
  }) {
    if (!pendingReg) {
      setError("Reinicie o pagamento.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const confirmed = await api.confirmTournamentPay(pendingReg.id, payload);
      if (confirmed.payment_status !== "paid") {
        setError("Pagamento ainda não confirmado.");
        return;
      }
      setPendingReg(confirmed);
      setDone(true);
      trackPurchase({
        transaction_id: confirmed.id,
        item_id: "bsak",
        item_name: "Inscrição BSAK",
        value: bsak.entryFeeReais,
      });
      router.push(`${bsakGridHref(confirmed.id)}?welcome=1`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no pagamento.");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) {
    return <div className="px-6 py-28 text-center text-silver">Carregando inscrição…</div>;
  }

  if (done) {
    return (
      <div className="px-6 py-28 text-center text-silver">
        Pagamento confirmado — abrindo seu grid…
      </div>
    );
  }

  return (
    <GlassShell bg={bsak.banner}>
      <div className="mx-auto max-w-lg pb-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-lime">
          Inscrição BSAK · R$ {bsak.entryFeeReais}
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase text-white">
          {stage ? stage.stage : "Escolha a etapa"}
        </h1>
        <p className="mt-2 text-sm text-silver">
          {stage
            ? `${stage.dates} · só nome, telefone e e-mail para pagar`
            : "Depois você completa horário e dados do piloto"}
        </p>

        <ol className="mt-5 flex gap-2">
          {(
            [
              ["uf", "Estado"],
              ["lead", "Dados"],
              ["pagar", "Pagar"],
            ] as const
          ).map(([key, label]) => (
            <li
              key={key}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                step === key ? "bg-lime text-racing" : "border border-white/15 text-silver"
              }`}
            >
              {label}
            </li>
          ))}
        </ol>

        {step === "uf" ? (
          <GlassPanel className="mt-5 !rounded-2xl p-5">
            <h2 className="font-display text-3xl text-white">Onde você corre?</h2>
            <p className="mt-2 text-sm text-silver">Toque no seu estado para começar.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {bsakUfs.map((code) => {
                const row = getBsakStageByUf(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setUf(code);
                      setError(null);
                      setStep("lead");
                      setLeadIndex(0);
                      router.replace(`/torneios/bsak/inscrever?uf=${code}`);
                    }}
                    className="rounded-2xl border border-white/12 bg-black/40 px-2 py-4 text-center transition active:scale-[0.98] hover:border-lime/50"
                  >
                    <p className="font-display text-2xl text-lime">{code}</p>
                    <p className="mt-1 text-[10px] leading-tight text-silver">
                      {row?.stage.split(" ")[0]}
                    </p>
                  </button>
                );
              })}
            </div>
            <Button href="/#agenda" variant="ghost" className="mt-5 w-full">
              Voltar
            </Button>
          </GlassPanel>
        ) : null}

        {step === "lead" && stage && currentLead ? (
          <GlassPanel className="mt-5 !rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-lime">
                {stage.uf} · {stage.stage}
              </p>
              <p className="text-xs text-silver">
                {leadIndex + 1}/{leadSteps.length}
              </p>
            </div>
            <div className="mt-3 flex gap-1.5">
              {leadSteps.map((item, i) => (
                <div
                  key={item.key}
                  className={`h-1 flex-1 rounded-full ${i <= leadIndex ? "bg-lime" : "bg-white/15"}`}
                />
              ))}
            </div>

            <form
              className="mt-8"
              onSubmit={(e) => {
                e.preventDefault();
                advanceLead();
              }}
            >
              <h2 className="font-display text-3xl leading-tight text-white sm:text-4xl">
                {currentLead.title}
              </h2>
              {currentLead.hint ? (
                <p className="mt-2 text-sm text-silver">{currentLead.hint}</p>
              ) : null}

              <div className="mt-6">
                {currentLead.key === "fullName" ? (
                  <input
                    autoFocus
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                    placeholder="Nome completo"
                    autoComplete="name"
                    required
                  />
                ) : null}
                {currentLead.key === "phone" ? (
                  <input
                    autoFocus
                    value={phone}
                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                    className={inputClass}
                    inputMode="tel"
                    placeholder="(11) 99999-9999"
                    autoComplete="tel"
                    required
                  />
                ) : null}
                {currentLead.key === "email" ? (
                  <input
                    autoFocus
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="seu@email.com"
                    autoComplete="email"
                    required
                    disabled={!!user}
                  />
                ) : null}
              </div>

              {currentLead.key === "email" && !user && !needLogin ? (
                <p className="mt-4 text-sm text-silver">
                  Já tem conta? Informe o e-mail e continue — pedimos a senha se precisar.
                </p>
              ) : null}

              {needLogin ? (
                <div className="mt-6 rounded-2xl border border-lime/35 bg-lime/10 p-4">
                  <p className="font-display text-xl text-white">Entre para continuar</p>
                  <p className="mt-1 text-sm text-silver">
                    {email} já tem conta. Digite a senha sem sair da inscrição.
                  </p>
                  <input
                    autoFocus
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    placeholder="Sua senha"
                    autoComplete="current-password"
                  />
                  <Button
                    type="button"
                    className="mt-4 w-full"
                    disabled={busy}
                    onClick={() => void loginAndContinue()}
                  >
                    {busy ? "Entrando…" : "Entrar e pagar"}
                  </Button>
                  <a
                    href={`/entrar?next=${encodeURIComponent(nextPath)}`}
                    className="mt-3 block text-center text-xs text-silver hover:text-lime"
                  >
                    Esqueci a senha / outra conta
                  </a>
                </div>
              ) : null}

              <div className="mt-8 flex flex-col gap-3">
                {!needLogin ? (
                  <Button type="submit" disabled={busy} className="w-full">
                    {busy
                      ? "Preparando pagamento…"
                      : leadIndex >= leadSteps.length - 1
                        ? `Continuar · pagar ${formatBRL(feeCents / 100)}`
                        : "Próximo"}
                  </Button>
                ) : null}
                {leadIndex > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setError(null);
                      setLeadIndex((i) => i - 1);
                    }}
                  >
                    Voltar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setStep("uf");
                      setError(null);
                    }}
                  >
                    Trocar estado
                  </Button>
                )}
              </div>
            </form>
          </GlassPanel>
        ) : null}

        {step === "pagar" && stage ? (
          <div className="mt-5 space-y-4">
            <GlassPanel className="!rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">
                Resumo
              </p>
              <p className="mt-2 font-display text-3xl text-white">{fullName}</p>
              <p className="mt-1 text-sm text-silver">
                {stage.stage} ({stage.uf}) · {phone} · {email}
              </p>
              <p className="mt-4 font-display text-4xl text-lime">{formatBRL(feeCents / 100)}</p>
              <p className="mt-2 text-xs text-silver">
                Horário e dados do piloto você completa depois do pagamento.
              </p>
            </GlassPanel>

            <GlassPanel className="!rounded-2xl p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">
                O que está incluso
              </p>
              <ul className="mt-3 space-y-2 text-sm text-silver">
                <li>· Time attack de 2 voltas na classificatória {stage.uf}</li>
                <li>· Vaga no grid digital com countdown e lembretes</li>
                <li>· Chance de ir à final em {bsak.finals.stage}</li>
                <li>· Pagamento seguro · Pix ou cartão</li>
              </ul>
              <p className="mt-3 text-xs text-silver">
                Time attack de 2 voltas · peso mín. 60 kg · capacete obrigatório
              </p>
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
                  className={`flex-1 rounded-full px-4 py-2.5 text-sm transition ${
                    method === item
                      ? "bg-lime/20 font-semibold text-lime"
                      : "border border-white/15 text-silver"
                  }`}
                >
                  {item === "pix" ? "Pix" : "Cartão"}
                </button>
              ))}
            </div>

            {method === "pix" ? (
              <GlassPanel className="!rounded-2xl p-5">
                <p className="text-sm text-silver">
                  Escaneie ou copie o Pix. Depois toque em confirmar.
                </p>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qr}
                    alt="QR Code Pix"
                    className="mx-auto mt-5 rounded-xl bg-white p-3"
                  />
                ) : null}
                <div className="mt-4 break-all rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-[11px] text-silver">
                  {pix}
                </div>
                <div className="mt-4 flex flex-col gap-3">
                  <Button
                    variant="ghost"
                    className="w-full"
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
                    className="w-full"
                    disabled={busy || !pendingReg}
                    onClick={() => void pay({ method: "pix" })}
                  >
                    {busy ? "Confirmando…" : "Já paguei · confirmar"}
                  </Button>
                </div>
              </GlassPanel>
            ) : (
              <GlassPanel className="!rounded-2xl p-5">
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    void pay({ method: "card", holder, number, expiry, cvv });
                  }}
                  className="space-y-4"
                >
                  <label className="block text-sm text-silver">
                    Nome no cartão
                    <input
                      required
                      value={holder}
                      onChange={(e) => setHolder(e.target.value)}
                      className={inputClass}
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
                      className={inputClass}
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
                        className={inputClass}
                      />
                    </label>
                    <label className="block text-sm text-silver">
                      CVV
                      <input
                        required
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        className={inputClass}
                      />
                    </label>
                  </div>
                  <Button type="submit" disabled={busy || !pendingReg} className="w-full">
                    {busy ? "Processando…" : `Pagar ${formatBRL(feeCents / 100)}`}
                  </Button>
                </form>
              </GlassPanel>
            )}

            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                setStep("lead");
                setLeadIndex(leadSteps.length - 1);
              }}
            >
              Voltar
            </Button>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm text-red-400">{error}</p> : null}

        {stage ? (
          <p className="mt-6 text-center text-xs text-silver">
            <a href={bsakStageHref(stage.uf)} className="hover:text-lime">
              Ver detalhes da etapa {stage.uf}
            </a>
          </p>
        ) : null}
      </div>
    </GlassShell>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3.5 text-base text-white outline-none focus:border-lime";

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
