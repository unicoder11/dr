"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { friendlyError } from "@/lib/errors";
import { digitsOnly, maskCPF, maskPhone, validCPF } from "@/lib/pilot";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { brand } from "@/lib/brand";
import { bsakSignupHref } from "@/lib/bsak";

export function CadastroClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuth();
  const next = params.get("next") || "";
  const refCode = params.get("ref") || "";

  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (fullName.trim().length < 2) return setError("Informe seu nome.");
    if (!validCPF(cpf)) return setError("Informe um CPF válido.");
    if (digitsOnly(phone).length < 10) return setError("Informe um telefone com DDD.");
    setError(null);
    setLoading(true);
    try {
      const user = await api.register({
        full_name: fullName.trim(),
        cpf,
        phone,
        referral_code: refCode || undefined,
      });
      setUser(user);
      trackEvent("sign_up", { method: "cpf" });
      if (next.startsWith("/")) router.push(next);
      else router.push(bsakSignupHref);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassShell bg={brand.images.winners} className="!pt-[4.75rem] md:!pt-24">
      <div className="mx-auto flex min-h-[calc(100svh-8rem)] w-full max-w-lg flex-col justify-center">
        <GlassPanel className="!rounded-[28px] p-5 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-lime">Cadastro</p>
          <h1 className="mt-2 font-display text-4xl uppercase text-white">Seus dados</h1>
          <p className="mt-2 text-sm text-silver">
            Só nome, CPF e telefone. Sem senha. O BSAK é somente para piloto amador.
          </p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block text-sm text-silver">
              Nome completo
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                className={inputClass}
              />
            </label>
            <label className="block text-sm text-silver">
              CPF
              <input
                value={cpf}
                onChange={(e) => setCpf(maskCPF(e.target.value))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="000.000.000-00"
                className={inputClass}
              />
            </label>
            <label className="block text-sm text-silver">
              Telefone
              <input
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(11) 99999-9999"
                className={inputClass}
              />
            </label>
            {error ? <p className="text-sm text-red-400">{error}</p> : null}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Salvando…" : "Continuar"}
            </Button>
          </form>
        </GlassPanel>
        <p className="mt-5 text-center text-sm text-silver">
          Já tem inscrição?{" "}
          <Link href="/entrar" className="font-semibold text-lime hover:brightness-110">
            Entrar
          </Link>
        </p>
      </div>
    </GlassShell>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-2xl border border-white/15 bg-black/35 px-4 py-3.5 text-base text-white outline-none focus:border-lime";
