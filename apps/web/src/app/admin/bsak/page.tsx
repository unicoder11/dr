"use client";

import { useEffect, useState } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminShell } from "@/components/admin/AdminShell";
import { GlassPanel } from "@/components/ui/Glass";
import { api, type TournamentRegistration } from "@/lib/api";
import { bsakUfs, formatBRL } from "@/lib/bsak";

export default function AdminBsakPage() {
  return (
    <AdminGate>
      {() => <BsakAdmin />}
    </AdminGate>
  );
}

function BsakAdmin() {
  const [uf, setUf] = useState("");
  const [rows, setRows] = useState<TournamentRegistration[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .adminTournamentRegistrations(uf || undefined)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "erro"))
      .finally(() => setLoading(false));
  }, [uf]);

  const paid = rows.filter((r) => r.payment_status === "paid");
  const totalCents = paid.reduce((acc, r) => acc + r.fee_cents, 0);

  return (
    <AdminShell
      title="BSAK"
      subtitle="Inscrições por etapa estadual · taxa R$ 350"
    >
      {error ? <p className="mb-4 text-red-400">{error}</p> : null}

      <div className="mb-4 flex flex-wrap gap-2">
        <Filter active={!uf} onClick={() => setUf("")}>
          Todos
        </Filter>
        {bsakUfs.map((code) => (
          <Filter key={code} active={uf === code} onClick={() => setUf(code)}>
            {code}
          </Filter>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Inscrições" value={String(rows.length)} />
        <Stat label="Pagas" value={String(paid.length)} />
        <Stat label="Recebido" value={formatBRL(totalCents / 100)} />
      </div>

      <GlassPanel className="overflow-hidden !rounded-2xl">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-silver">
              <tr>
                <th className="px-4 py-3 font-medium">Quando</th>
                <th className="px-4 py-3 font-medium">Piloto</th>
                <th className="px-4 py-3 font-medium">Contato</th>
                <th className="px-4 py-3 font-medium">Prova</th>
                <th className="px-4 py-3 font-medium">Etapa</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Valor</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-silver">
                    Carregando…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-silver">
                    Nenhuma inscrição ainda.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="border-t border-white/10">
                    <td className="whitespace-nowrap px-4 py-3 text-silver">
                      {new Date(r.created_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-white">{r.full_name || r.user_display_name || r.username}</p>
                      <p className="text-xs text-silver">
                        CPF {r.cpf || "—"} · {r.weight_kg != null ? `${r.weight_kg} kg` : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm text-silver">
                      <p>{r.email || r.user_email}</p>
                      <p>@{String(r.instagram || "").replace(/^@/, "") || "—"}</p>
                      <p>{r.phone || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-white">
                      {r.slot_starts_at
                        ? new Date(r.slot_starts_at).toLocaleString("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-white">
                      {r.event_uf} · {r.event_stage_name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          r.payment_status === "paid" ? "text-lime" : "text-silver"
                        }
                      >
                        {r.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white">
                      {(r.fee_cents / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </AdminShell>
  );
}

function Filter({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wide ${
        active ? "bg-lime text-racing" : "border border-white/15 text-silver"
      }`}
    >
      {children}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-silver">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl text-white">{value}</p>
    </div>
  );
}
