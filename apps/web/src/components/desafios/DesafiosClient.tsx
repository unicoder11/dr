"use client";

import { useEffect, useState } from "react";
import { api, type Arena, type Challenge, type Modality } from "@/lib/api";
import { ChallengeCard } from "@/components/challenge/ChallengeCard";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { PageHero } from "@/components/brand/PageHero";
import { brand } from "@/lib/brand";

export function DesafiosClient({
  initialItems,
  initialModalities,
  initialArenas,
  initialModality = "",
  initialArena = "",
}: {
  initialItems: Challenge[];
  initialModalities: Modality[];
  initialArenas: Arena[];
  initialModality?: string;
  initialArena?: string;
}) {
  const [items, setItems] = useState<Challenge[]>(initialItems);
  const [modality, setModality] = useState(initialModality);
  const [arena, setArena] = useState(initialArena);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (modality === initialModality && arena === initialArena) {
      setItems(initialItems);
      return;
    }
    setLoading(true);
    api
      .challenges({
        modality: modality || undefined,
        arena: arena || undefined,
      })
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : "erro"))
      .finally(() => setLoading(false));
  }, [modality, arena, initialModality, initialArena, initialItems]);

  return (
    <GlassShell bg={brand.images.challenge}>
      <PageHero
        image={brand.images.challenge}
        eyebrow="DR CHALLENGES"
        title="Desafios"
        subtitle="Marketplace multi-arena — filtre, entre e compete."
        priority
      />
      <GlassPanel className="mt-4 overflow-hidden p-5 md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            <FilterChip active={!arena} onClick={() => setArena("")}>
              Todas arenas
            </FilterChip>
            {initialArenas.map((a) => (
              <FilterChip key={a.id} active={arena === a.slug} onClick={() => setArena(a.slug)}>
                {a.name}
              </FilterChip>
            ))}
          </div>
          <Button href="/app/desafios/novo">Criar desafio</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <FilterChip active={!modality} onClick={() => setModality("")}>
            Todas modalidades
          </FilterChip>
          {initialModalities.map((m) => (
            <FilterChip
              key={m.id}
              active={modality === m.slug}
              onClick={() => setModality(m.slug)}
            >
              {m.name}
            </FilterChip>
          ))}
        </div>
        {loading && <p className="mt-10 text-silver">Carregando...</p>}
        {error && <p className="mt-10 text-red-400">{error}</p>}
        {!loading && !error && items.length === 0 && (
          <p className="mt-10 text-silver">Nenhum desafio publicado ainda.</p>
        )}
        <div className="mt-8 grid gap-4">
          {items.map((c) => (
            <ChallengeCard key={c.id} challenge={c} />
          ))}
        </div>
      </GlassPanel>
    </GlassShell>
  );
}

function FilterChip({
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
      className={`rounded-full px-3 py-1.5 text-sm transition ${
        active
          ? "bg-lime font-semibold text-racing"
          : "border border-white/15 bg-white/5 text-silver hover:border-lime"
      }`}
    >
      {children}
    </button>
  );
}
