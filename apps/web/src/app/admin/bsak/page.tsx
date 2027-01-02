"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminShell, AdminStat, AdminTable } from "@/components/admin/AdminShell";
import {
  api,
  type TournamentAdminSummary,
  type TournamentRegistration,
  type TournamentWaitlistEntry,
} from "@/lib/api";
import { bsak, bsakUfs, formatBRL, getBsakStageByUf } from "@/lib/bsak";

export default function AdminBsakPage() {
  return (
    <AdminGate>
      {() => <BsakAdmin />}
    </AdminGate>
  );
}

function BsakAdmin() {
  const [uf, setUf] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<TournamentRegistration[]>([]);
  const [summary, setSummary] = useState<TournamentAdminSummary | null>(null);
  const [waitlist, setWaitlist] = useState<TournamentWaitlistEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setSearch(query.trim()), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    api
      .adminTournamentWaitlist()
      .then(setWaitlist)
      .catch((e) => setError(e instanceof Error ? e.message : "erro"));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.adminTournamentSummary("BSAK"),
      api.adminTournamentRegistrations({
        uf: uf || undefined,
        status: status || undefined,
        q: search || undefined,
      }),
    ])
      .then(([sum, list]) => {
        setSummary(sum);
        setRows(list);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "erro"))
      .finally(() => setLoading(false));
  }, [uf, status, search]);

  const stageRows = useMemo(() => {
    const byUf = new Map((summary?.by_stage ?? []).map((s) => [s.uf, s]));
    return bsak.classificatorias.map((stage) => {
      const live = byUf.get(stage.uf);
      return {
        uf: stage.uf,
        stage: stage.stage,
        dates: stage.dates,
        plannedEntries: stage.entries,
        finalSlots: stage.slots,
        total: live?.total ?? 0,
        paid: live?.paid ?? 0,
        pending: live?.pending ?? 0,
        paidCents: live?.paid_cents ?? 0,
      };
    });
  }, [summary]);

  const filteredPaid = rows.filter((r) => r.payment_status === "paid").length;
  const filteredPending = rows.length - filteredPaid;
  const filteredPaidCents = rows
    .filter((r) => r.payment_status === "paid")
    .reduce((acc, r) => acc + r.fee_cents, 0);

  function exportCsv() {
    const header = [
      "criado_em",
      "piloto",
      "nome_de_guerra",
      "cpf",
      "peso_kg",
      "email",
      "instagram",
      "telefone",
      "uf",
      "etapa",
      "prova",
      "status",
      "metodo",
      "valor_centavos",
    ];
    const lines = rows.map((r) =>
      [
        r.created_at,
        r.full_name || r.user_display_name || r.username || "",
        r.callsign || "",
        r.cpf || "",
        r.weight_kg ?? "",
        r.email || r.user_email || "",
        r.instagram || "",
        r.phone || "",
        r.event_uf || "",
        r.event_stage_name || "",
        r.slot_starts_at || "",
        r.payment_status,
        r.method,
        r.fee_cents,
      ]
        .map(csvEscape)
        .join(","),
    );
    downloadCsv(`bsak-inscricoes${uf ? `-${uf}` : ""}${status ? `-${status}` : ""}.csv`, [
      header.join(","),
      ...lines,
    ]);
  }

  function exportWaitlist() {
    downloadCsv("bsak-lista-de-espera.csv", [
      "criado_em,uf,nome,cpf,telefone,origem",
      ...waitlist.map((w) =>
        [w.created_at, w.uf, w.full_name, w.cpf || "", w.phone, w.source].map(csvEscape).join(","),
      ),
    ]);
  }

  return (
    <AdminShell
      title="BSAK"
      subtitle={`Inscrições e caixa da temporada ${summary?.season ?? bsak.season} · taxa ${formatBRL(bsak.entryFeeReais)}`}
      actions={
        <button
          type="button"
          onClick={exportCsv}
          disabled={rows.length === 0}
          className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-lime hover:text-lime disabled:opacity-40"
        >
          Exportar CSV
        </button>
      }
    >
      {error ? <p className="mb-4 text-red-400">{error}</p> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStat label="Inscrições" value={summary?.total ?? "—"} hint="todas as etapas" />
        <AdminStat label="Pagas" value={summary?.paid ?? "—"} hint="confirmadas" />
        <AdminStat label="Pendentes" value={summary?.pending ?? "—"} hint="aguardando pagamento" />
        <AdminStat
          label="Recebido"
          value={summary ? formatCents(summary.paid_cents) : "—"}
          hint={`${summary?.paid ?? 0} pagamentos`}
        />
        <AdminStat
          label="Em aberto"
          value={summary ? formatCents(summary.pending_cents) : "—"}
          hint="ainda não liquidados"
        />
      </div>

      <section className="mb-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-white">Por etapa</h2>
            <p className="text-sm text-silver">Contagem e caixa por estado</p>
          </div>
        </div>
        <AdminTable>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-silver">
              <tr>
                <th className="px-4 py-3 font-medium">UF</th>
                <th className="px-4 py-3 font-medium">Etapa</th>
                <th className="px-4 py-3 font-medium">Datas</th>
                <th className="px-4 py-3 font-medium">Pagas</th>
                <th className="px-4 py-3 font-medium">Pend.</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Meta</th>
                <th className="px-4 py-3 font-medium">Recebido</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {stageRows.map((s) => {
                const fill =
                  s.plannedEntries > 0
                    ? Math.min(100, Math.round((s.paid / s.plannedEntries) * 100))
                    : 0;
                return (
                  <tr key={s.uf} className="border-t border-white/10">
                    <td className="px-4 py-3 font-semibold text-lime">{s.uf}</td>
                    <td className="px-4 py-3 text-white">{s.stage}</td>
                    <td className="px-4 py-3 text-silver">{s.dates}</td>
                    <td className="px-4 py-3 text-white">{s.paid}</td>
                    <td className="px-4 py-3 text-silver">{s.pending}</td>
                    <td className="px-4 py-3 text-white">{s.total}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-silver">
                          {s.paid}/{s.plannedEntries}
                        </span>
                        <span className="text-xs text-lime">{fill}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-lime"
                          style={{ width: `${fill}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white">{formatCents(s.paidCents)}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setUf(s.uf)}
                        className="text-xs font-semibold uppercase tracking-wide text-silver hover:text-lime"
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AdminTable>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-white">Inscrições</h2>
            <p className="text-sm text-silver">
              {loading
                ? "Carregando…"
                : `${rows.length} na lista · ${filteredPaid} pagas · ${filteredPending} pendentes · ${formatCents(filteredPaidCents)}`}
            </p>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar nome, CPF, e-mail, @…"
            className="w-full max-w-xs rounded-full border border-white/15 bg-black/40 px-4 py-2 text-sm text-white outline-none placeholder:text-silver/60 focus:border-lime"
          />
        </div>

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

        <div className="mb-4 flex flex-wrap gap-2">
          <Filter active={!status} onClick={() => setStatus("")}>
            Qualquer status
          </Filter>
          <Filter active={status === "paid"} onClick={() => setStatus("paid")}>
            Pagas
          </Filter>
          <Filter active={status === "pending"} onClick={() => setStatus("pending")}>
            Pendentes
          </Filter>
        </div>

        <AdminTable>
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
                    Nenhuma inscrição com esses filtros.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const stage = getBsakStageByUf(r.event_uf || "");
                  return (
                    <tr key={r.id} className="border-t border-white/10">
                      <td className="whitespace-nowrap px-4 py-3 text-silver">
                        {new Date(r.created_at).toLocaleString("pt-BR")}
                      </td>
                    <td className="px-4 py-3">
                      <p className="text-white">
                        {r.callsign || r.full_name || r.user_display_name || r.username}
                      </p>
                      <p className="text-xs text-silver">
                        {r.callsign && r.full_name ? `${r.full_name} · ` : ""}
                        CPF {r.cpf || "—"} ·{" "}
                        {r.weight_kg != null ? `${r.weight_kg} kg` : "—"}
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
                        {r.event_uf} · {r.event_stage_name || stage?.stage || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={r.payment_status} />
                      </td>
                      <td className="px-4 py-3 text-white">
                        {formatCents(r.fee_cents)}
                        <p className="text-xs uppercase text-silver">{r.method}</p>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </AdminTable>
      </section>

      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-white">Lista de espera</h2>
            <p className="text-sm text-silver">{waitlist.length} contatos</p>
          </div>
          <button
            type="button"
            onClick={exportWaitlist}
            disabled={waitlist.length === 0}
            className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-lime hover:text-lime disabled:opacity-40"
          >
            Exportar lista
          </button>
        </div>
        <AdminTable>
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-silver">
              <tr>
                {["Quando", "UF", "Nome", "Contato", "Origem"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {waitlist.slice(0, 100).map((w) => (
                <tr key={w.id} className="border-t border-white/10 text-silver">
                  <td className="whitespace-nowrap px-4 py-3">
                    {new Date(w.created_at).toLocaleString("pt-BR")}
                  </td>
                  <td className="px-4 py-3 font-semibold text-lime">{w.uf}</td>
                  <td className="px-4 py-3 text-white">{w.full_name}</td>
                  <td className="px-4 py-3">
                    {w.cpf || w.email || "—"} · {w.phone}
                  </td>
                  <td className="px-4 py-3">{w.source || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTable>
        {waitlist.length > 100 ? (
          <p className="mt-2 text-xs text-silver">Mostrando os 100 mais recentes. O CSV traz todos.</p>
        ) : null}
      </section>
    </AdminShell>
  );
}

function StatusPill({ status }: { status: string }) {
  const paid = status === "paid";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${
        paid ? "bg-lime/20 text-lime" : "bg-white/10 text-silver"
      }`}
    >
      {paid ? "Paga" : status || "pendente"}
    </span>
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

function downloadCsv(name: string, lines: string[]) {
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function formatCents(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function csvEscape(value: string | number) {
  // Nome e e-mail vêm de formulário público: não deixar a planilha ler como fórmula.
  const s = String(value ?? "").replace(/^[=+\-@\t\r]/, "'$&");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
