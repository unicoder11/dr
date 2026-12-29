import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { ChallengeCard } from "@/components/challenge/ChallengeCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { getArena, getArenas, getChallenges } from "@/lib/public-data";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export async function generateStaticParams() {
  const arenas = await getArenas();
  return arenas.map((arena) => ({ slug: arena.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const arena = await getArena(slug);
  if (!arena) return { title: "Arena", robots: { index: false, follow: false } };
  const address =
    arena.address && typeof arena.address === "object"
      ? (arena.address as Record<string, string>)
      : {};
  const place = [address.city, address.state].filter(Boolean).join(" · ");
  return pageMetadata({
    title: `${arena.name}${place ? ` — ${place}` : ""}`,
    description:
      arena.description ||
      `Arena ${arena.name} da DESAFIOS REAIS. Reserve bateria e veja desafios publicados.`,
    path: `/arenas/${arena.slug}`,
    noIndex: arena.is_published === false,
  });
}

export default async function ArenaDetailPage({ params }: Props) {
  const { slug } = await params;
  const arena = await getArena(slug);
  if (!arena) notFound();
  const challenges = await getChallenges({ arena: arena.slug });

  const address =
    arena.address && typeof arena.address === "object"
      ? (arena.address as Record<string, string>)
      : {};

  return (
    <div className="mx-auto max-w-5xl px-6 py-28">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsActivityLocation",
          name: arena.name,
          description: arena.description,
          url: absoluteUrl(`/arenas/${arena.slug}`),
          address: {
            "@type": "PostalAddress",
            addressLocality: address.city,
            addressRegion: address.state,
            addressCountry: address.country || "BR",
          },
        }}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Arenas", path: "/arenas" },
          { name: arena.name, path: `/arenas/${arena.slug}` },
        ])}
      />
      <p className="text-xs uppercase tracking-widest text-lime">DR ARENA</p>
      <h1 className="mt-2 font-display text-5xl text-white md:text-6xl">{arena.name}</h1>
      <p className="mt-4 max-w-2xl text-silver">{arena.description}</p>
      {(address.city || address.state) && (
        <p className="mt-2 text-sm text-silver">
          {[address.city, address.state].filter(Boolean).join(" · ")}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {(arena.modalities || []).map((m) => (
          <Link
            key={m.id}
            href={`/modalidades/${m.slug}`}
            className="rounded-sm border border-lime/30 px-3 py-1 text-xs text-lime"
          >
            {m.name}
          </Link>
        ))}
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <BookingWidget arenaSlug={arena.slug} />
        <div>
          <h2 className="font-display text-3xl text-white">Desafios nesta arena</h2>
          <div className="mt-6 space-y-4">
            {challenges.length === 0 && (
              <p className="text-sm text-silver">Nenhum desafio publicado aqui.</p>
            )}
            {challenges.slice(0, 5).map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>
          <Link href={`/desafios?arena=${arena.slug}`} className="mt-4 inline-block text-sm text-lime">
            Ver todos →
          </Link>
        </div>
      </div>
      <div className="mt-10">
        <Button href="/arenas" variant="ghost">
          Voltar às arenas
        </Button>
      </div>
    </div>
  );
}
