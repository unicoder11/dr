"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/components/auth/AuthProvider";
import { friendlyError } from "@/lib/errors";
import { digitsOnly, maskCPF, maskPhone, validCPF } from "@/lib/pilot";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { brand } from "@/lib/brand";

export default function EntrarPage() {
  return (
    <Suspense fallback={<div className="px-6 py-28 text-center text-silver">Carregando…</div>}>
      <EntrarForm />
    </Suspense>
  );
}

function EntrarForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser } = useAuth();
  const next = params.get("next") || "";
  const [staff, setStaff] = useState(false);
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!staff) {
      if (!validCPF(cpf)) return setError("Informe um CPF válido.");
      if (digitsOnly(phone).length < 10) return setError("Informe o telefone com DDD.");
    }
    setLoading(true);
    try {
      const user = staff
        ? await api.login({ email, password })
        : await api.login({ cpf, phone });
      setUser(user);
      trackEvent("login", { method: staff ? "email" : "cpf" });
      if (next.startsWith("/")) {
        router.push(next);
      } else if (user.roles.includes("admin")) {
        router.push("/admin");
      } else {
        router.push("/app");
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassShell bg={brand.images.kart}>
      <GlassPanel className="mx-auto max-w-md overflow-hidden p-7 md:p-9">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-lime">CONTA</p>
        <h1 className="mt-2 font-display text-4xl tracking-wide text-white">Entrar</h1>
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          {staff ? (
            <>
              <label className="block text-sm text-silver">
                Email
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  type="email"
                  required
                  className={inputClass}
                />
              </label>
              <label className="block text-sm text-silver">
                Senha
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  type="password"
                  required
                  className={inputClass}
                />
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm text-silver">
                CPF
                <input
                  value={cpf}
                  onChange={(e) => setCpf(maskCPF(e.target.value))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="000.000.000-00"
                  required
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
                  required
                  className={inputClass}
                />
              </label>
            </>
          )}
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-silver">
          Novo por aqui?{" "}
          <Link href="/cadastro" className="font-semibold text-lime hover:brightness-110">
            Inscrever-se
          </Link>
        </p>
        <button
          type="button"
          onClick={() => {
            setStaff((v) => !v);
            setError(null);
          }}
          className="mt-4 w-full text-center text-xs text-silver/70 hover:text-lime"
        >
          {staff ? "Entrar com CPF e telefone" : "Acesso da equipe"}
        </button>
      </GlassPanel>
    </GlassShell>
  );
}

const inputClass =
  "mt-1 w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3 text-base text-white outline-none focus:border-lime";
