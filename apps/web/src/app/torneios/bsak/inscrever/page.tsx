"use client";

import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api, type TournamentRegistration } from "@/lib/api";
import { trackBeginCheckout, trackEvent } from "@/lib/analytics";
import { friendlyError } from "@/lib/errors";
import { getSource } from "@/lib/source";
import { useAuth } from "@/components/auth/AuthProvider";
import { MagicLinkButton } from "@/components/auth/MagicLinkButton";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { SupportLink } from "@/components/layout/SupportLink";
import {
  bsak,
  bsakEventSlug,
  bsakGridHref,
  bsakInscreverHref,
  bsakStageHref,
  formatBRL,
  getBsakStageByUf,
  isSeasonOpen,
  isStageOpen,
  venueLabel,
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
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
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
    setEmail(user.email);
    setNeedLogin(false);
  }, [user]);

  function onFormChange() {
    setError(null);
    if (started.current) return;
    started.current = true;
    trackEvent("form_start", { form: open ? "bsak_checkout" : "bsak_waitlist", uf });
  }

  function validate() {
    if (!stage) return "Escolha seu estado.";
    if (!fullName.trim()) return "Informe seu nome.";
    if (phone.replace(/\D/g, "").length < 10) return "Informe um WhatsApp com DDD.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Informe um e-mail válido.";
    if (needLogin && !password) return "Informe sua senha ou peça o link de acesso.";
    return null;
  }

  /** Cria a conta sem pedir senha; o acesso depois é pelo link enviado por e-mail. */
  async function ensureAccount() {
    if (user) return true;
    const mail = email.trim().toLowerCase();
    if (needLogin) {
      setUser(await api.login({ email: mail, password }));
      return true;
    }
    const base = mail.split("@")[0].replace(/[^a-z0-9_]/g, "").slice(0, 18) || "piloto";
    const register = (username: string) =>
      api.register({
        email: mail,
        password: randomPassword(),
        username,
        display_name: fullName.trim(),
      });
    try {
      const created = await register(base).catch((e) => {
        if (e instanceof Error && e.message === "username_taken") {
          return register(`${base}${Math.floor(1000 + Math.random() * 9000)}`);
        }
        throw e;
      });
      setUser(created);
      trackEvent("sign_up", { method: "email", item_id: "bsak" });
      return true;
    } catch (e) {
      if (e instanceof Error && e.message === "email_taken") {
        setNeedLogin(true);
        return false;
      }
      throw e;
    }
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
      email: email.trim(),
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
      <GlassShell bg={bsak.banner}>
        <GlassPanel className="mx-auto max-w-lg !rounded-2xl p-7 text-center">
          <h1 className="font-display text-4xl uppercase text-white">Você está na lista</h1>
          <p className="mt-3 text-silver">
            Avisaremos {email} quando a próxima temporada em {stage.stage} tiver data e local. A
            lista não tem custo e não garante vaga.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Entrei na lista de espera do BSAK, o campeonato de kart amador. Entra também: ${window.location.origin}${bsakInscreverHref(stage.uf)}&ref=amigo`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("share", { method: "whatsapp", item_id: "bsak_waitlist" })}
              className="lime-gradient-btn rounded-full px-6 py-3 text-sm font-semibold"
            >
              Chamar um amigo no WhatsApp
            </a>
            <Button href="/" variant="ghost">
              Voltar ao início
            </Button>
          </div>
        </GlassPanel>
      </GlassShell>
    );
  }

  return (
    <GlassShell bg={bsak.banner}>
      <div className="mx-auto max-w-lg pb-16">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">
          BSAK {bsak.season} · kart amador
        </p>
        <h1 className="mt-2 font-display text-4xl uppercase text-white">
          {open ? "Sua inscrição" : "Lista de espera"}
        </h1>
        <p className="mt-2 text-sm text-silver">
          {open
            ? "Preencha uma vez e pague com Pix ou cartão. O horário você escolhe em seguida."
            : `As inscrições ${stage ? `de ${stage.stage}` : `da temporada ${bsak.season}`} estão encerradas. Deixe seu contato e receba as datas da próxima temporada. Sem custo.`}
        </p>

        <GlassPanel className="mt-5 !rounded-2xl p-5">
          <form onSubmit={onSubmit} onChange={onFormChange} noValidate className="space-y-4">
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
              WhatsApp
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
            <label className="block text-sm text-silver">
              E-mail
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setNeedLogin(false);
                }}
                className={`${inputClass} disabled:opacity-60`}
                placeholder="seu@email.com"
                autoComplete="email"
                disabled={!!user && open}
              />
            </label>

            {needLogin && open ? (
              <div className="space-y-3 rounded-2xl border border-lime/35 bg-lime/10 p-4">
                <p className="text-sm text-white">Este e-mail já tem conta. Entre para continuar.</p>
                <MagicLinkButton email={email} next={bsakInscreverHref(uf)} />
                <label className="block text-sm text-silver">
                  Ou use sua senha
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                    autoComplete="current-password"
                  />
                </label>
              </div>
            ) : null}

            {stage && open ? (
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4 text-sm text-silver">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display text-xl text-white">{stage.stage}</p>
                  <p className="font-display text-2xl text-lime">{fee}</p>
                </div>
                <ul className="mt-3 space-y-1.5">
                  <li>
                    Datas: {stage.dates} de {bsak.season}
                  </li>
                  <li>{venueLabel(stage.uf)}</li>
                  <li>Horários: das 09h às 20h, você escolhe depois de pagar</li>
                  <li>Prova: {bsak.formatLabel}</li>
                  <li>Requisitos: peso mínimo de 60 kg, capacete e equipamento de segurança</li>
                </ul>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="text-sm text-red-400">
                {error}
              </p>
            ) : null}

            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Aguarde…" : open ? `Ir para o pagamento · ${fee}` : "Entrar na lista de espera"}
            </Button>
            <p className="text-center text-xs text-silver">
              {open
                ? "Pagamento na página do Mercado Pago. Não guardamos dados do seu cartão. "
                : "Usamos seu contato só para avisar sobre o BSAK. "}
              <Link href="/privacidade" className="underline hover:text-lime">
                Privacidade
              </Link>
            </p>
          </form>
        </GlassPanel>

        {mockReg ? (
          <GlassPanel className="mt-4 !rounded-2xl border border-amber-300/40 p-5">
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
          </GlassPanel>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          <SupportLink />
          {stage ? (
            <Link href={bsakStageHref(stage.uf)} className="text-silver hover:text-lime">
              Detalhes de {stage.stage}
            </Link>
          ) : null}
        </div>
      </div>
    </GlassShell>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-white/15 bg-racing/90 px-4 py-3.5 text-base text-white outline-none focus:border-lime";

function randomPassword() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
}

function maskPhone(v: string) {
  const all = v.replace(/\D/g, "");
  // Preenchimento automático costuma trazer o DDI.
  const d = (all.length > 11 && all.startsWith("55") ? all.slice(2) : all).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
