"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { api, type TournamentRegistration } from "@/lib/api";
import {
  bsak,
  bsakGridHref,
  bsakInscreverHref,
  bsakSignupHref,
  bsakStageHref,
  formatBRL,
  getBsakStageByUf,
  isSeasonOpen,
  isStageOpen,
} from "@/lib/bsak";

export default function AppHubPage() {
  const { user, loading, logout } = useAuth();
  const [regs, setRegs] = useState<TournamentRegistration[]>([]);

  useEffect(() => {
    if (!user) return;
    api
      .myTournamentRegistrations()
      .then(setRegs)
      .catch(() => setRegs([]));
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-lg px-6 py-32 text-center">
        <p className="text-silver">Faça login para acessar o hub.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button href="/entrar">Entrar</Button>
          <Button href="/cadastro" variant="ghost">
            Criar conta
          </Button>
        </div>
      </div>
    );
  }

  if (loading || !user) {
    return <div className="px-6 py-32 text-center text-silver">Carregando...</div>;
  }

  const paidRegs = regs.filter((r) => r.payment_status === "paid");
  // Pendências de etapas encerradas não podem mais ser pagas.
  const pendingRegs = regs.filter((r) => {
    const stage = getBsakStageByUf(r.event_uf || "");
    return r.payment_status === "pending" && stage && isStageOpen(stage);
  });

  return (
    <div className="mx-auto max-w-4xl px-6 py-28">
      <p className="text-lime font-display tracking-widest">HUB</p>
      <h1 className="mt-2 font-display text-5xl text-white">Olá, {user.display_name}</h1>
      <p className="mt-2 text-silver">
        <Link href={`/u/${user.username}`} className="hover:text-lime">
          @{user.username}
        </Link>
      </p>

      <section
        id="inscricoes"
        className="mt-10 scroll-mt-28 rounded-2xl border border-lime/35 bg-lime/10 p-5 md:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-lime">
              Minhas inscrições · {bsak.name}
            </p>
            <h2 className="mt-2 font-display text-3xl text-white">Campeonato amador</h2>
          </div>
          <Button href={bsakSignupHref} variant="ghost" className="!text-xs">
            {isSeasonOpen() ? "Nova inscrição" : "Lista de espera"}
          </Button>
        </div>
        {pendingRegs.length > 0 ? (
          <ul className="mt-5 space-y-3">
            {pendingRegs.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3"
              >
                <div>
                  <p className="font-display text-xl text-white">
                    {r.event_uf} · {r.event_stage_name}
                  </p>
                  <p className="text-xs text-silver">
                    Pagamento pendente — finalize para travar a vaga
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-amber-300">aguardando pagamento</p>
                  <Link
                    href={bsakInscreverHref(r.event_uf || "")}
                    className="text-xs text-silver hover:text-lime"
                  >
                    Continuar pagamento →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {paidRegs.length === 0 ? (
          <p className={`text-sm text-silver ${pendingRegs.length > 0 ? "mt-4" : "mt-4"}`}>
            {pendingRegs.length > 0
              ? "Nenhuma inscrição confirmada ainda. Conclua o pagamento acima."
              : isSeasonOpen()
                ? `Você ainda não está inscrito em nenhuma etapa. Escolha seu estado e pague ${formatBRL(bsak.entryFeeReais)}.`
                : "As inscrições desta temporada estão encerradas. Entre na lista de espera da próxima."}
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {paidRegs.map((r) => {
              const incomplete = !r.profile_complete || !r.slot_starts_at;
              return (
                <li
                  key={r.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    incomplete
                      ? "border-lime/40 bg-lime/10"
                      : "border-white/10 bg-black/30"
                  }`}
                >
                  <div>
                    <p className="font-display text-xl text-white">
                      {r.callsign ? `${r.callsign} · ` : ""}
                      {r.event_uf} · {r.event_stage_name}
                    </p>
                    <p className="text-xs text-silver">
                      {incomplete
                        ? "Pago · falta completar dados e horário"
                        : r.slot_starts_at
                          ? new Date(r.slot_starts_at).toLocaleString("pt-BR", {
                              timeZone: "America/Sao_Paulo",
                              weekday: "short",
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : r.event_dates_label}
                    </p>
                    {r.instagram ? (
                      <p className="text-xs text-silver">
                        @{r.instagram.replace(/^@/, "")}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${
                        incomplete ? "text-lime" : "text-lime"
                      }`}
                    >
                      {incomplete ? "completar inscrição" : "confirmada · paga"}
                    </p>
                    <Link
                      href={bsakGridHref(r.id)}
                      className="block text-xs text-silver hover:text-lime"
                    >
                      {incomplete ? "Completar agora →" : "Acompanhar grid →"}
                    </Link>
                    {!incomplete ? (
                      <Link
                        href={bsakStageHref(r.event_uf || "")}
                        className="text-xs text-silver hover:text-lime"
                      >
                        Ver etapa →
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Link className="border border-white/10 p-5 hover:border-lime" href={`/u/${user.username}`}>
          <h2 className="font-display text-2xl text-white">Meu perfil</h2>
          <p className="mt-1 text-sm text-silver">Seguidores e conquistas</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/indicacao">
          <h2 className="font-display text-2xl text-white">Indicação</h2>
          <p className="mt-1 text-sm text-silver">Link de referral</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/creator">
          <h2 className="font-display text-2xl text-white">Creator stats</h2>
          <p className="mt-1 text-sm text-silver">Views, shares, wins</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/influenciadores">
          <h2 className="font-display text-2xl text-white">Influenciadores</h2>
          <p className="mt-1 text-sm text-silver">Leaderboard growth</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/desafios">
          <h2 className="font-display text-2xl text-white">Desafios</h2>
          <p className="mt-1 text-sm text-silver">Explorar marketplace</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/desafios/novo">
          <h2 className="font-display text-2xl text-white">Criar desafio</h2>
          <p className="mt-1 text-sm text-silver">Novo confronto SMK</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/calendario">
          <h2 className="font-display text-2xl text-white">Calendário</h2>
          <p className="mt-1 text-sm text-silver">Agenda pessoal</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/convites">
          <h2 className="font-display text-2xl text-white">Convites</h2>
          <p className="mt-1 text-sm text-silver">Pendentes</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/notificacoes">
          <h2 className="font-display text-2xl text-white">Notificações</h2>
          <p className="mt-1 text-sm text-silver">Alertas in-app</p>
        </Link>
        <Link className="border border-white/10 p-5 hover:border-lime" href="/app/reservas">
          <h2 className="font-display text-2xl text-white">Reservas</h2>
          <p className="mt-1 text-sm text-silver">Slots SMK + pagamento</p>
        </Link>
        {user.roles.some((r) =>
          ["admin", "organizer", "arena_operator"].includes(r),
        ) && (
          <Link className="border border-lime/40 p-5 hover:border-lime" href="/ops">
            <h2 className="font-display text-2xl text-white">Ops</h2>
            <p className="mt-1 text-sm text-silver">Check-in e resultados</p>
          </Link>
        )}
        {user.roles.includes("admin") && (
          <Link className="border border-lime/40 p-5 hover:border-lime" href="/admin">
            <h2 className="font-display text-2xl text-white">Admin</h2>
            <p className="mt-1 text-sm text-silver">Usuários e flags</p>
          </Link>
        )}
        <Link className="border border-white/10 p-5 hover:border-lime" href="/rankings">
          <h2 className="font-display text-2xl text-white">Rankings</h2>
          <p className="mt-1 text-sm text-silver">Classificação</p>
        </Link>
      </div>
      <button
        className="mt-10 text-sm text-silver underline hover:text-lime"
        onClick={async () => {
          await logout();
          window.location.href = "/";
        }}
      >
        Sair
      </button>
    </div>
  );
}
