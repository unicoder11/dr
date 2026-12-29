import type { Metadata } from "next";
import Link from "next/link";
import { GlassShell } from "@/components/layout/GlassShell";
import { PageHero } from "@/components/brand/PageHero";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/lib/brand";
import { getLiveStreams } from "@/lib/public-data";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const items = await getLiveStreams();
  return pageMetadata({
    title: "Media & Live — DESAFIOS REAIS",
    description: "Transmissões e highlights das arenas DESAFIOS REAIS.",
    path: "/media",
    image: brand.images.winners,
    noIndex: items.length === 0,
  });
}

export default async function MediaHubPage() {
  const items = await getLiveStreams();

  return (
    <GlassShell bg={brand.images.winners}>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Media", path: "/media" },
        ])}
      />
      <PageHero
        image={brand.images.winners}
        eyebrow="DR MEDIA"
        title="Media & Live"
        subtitle="Transmissões e highlights das arenas."
        priority
      />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {items.map((ls) => (
          <article key={ls.id} className="glass-card overflow-hidden">
            {ls.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ls.cover_url} alt="" className="h-44 w-full object-cover" />
            ) : (
              <div className="flex h-44 items-center justify-center bg-gradient-to-br from-racing via-graphite to-black">
                <span className="font-display text-3xl tracking-widest text-lime/80">LIVE</span>
              </div>
            )}
            <div className="p-5">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em]">
                <StatusDot status={ls.status} />
                <span className="text-silver">{ls.status}</span>
                {ls.is_demo && <span className="text-lime">demo</span>}
              </div>
              <h2 className="mt-2 font-display text-2xl tracking-wide text-white">{ls.title}</h2>
              <p className="mt-2 text-sm text-silver">{ls.description}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-silver">
                {ls.arena_name && (
                  <Link href={`/arenas/${ls.arena_slug}`} className="text-lime">
                    {ls.arena_name}
                  </Link>
                )}
                {ls.starts_at && (
                  <span>
                    {new Date(ls.starts_at).toLocaleString("pt-BR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {items.length === 0 && (
        <p className="mt-8 text-silver">Nenhuma transmissão listada.</p>
      )}
    </GlassShell>
  );
}

function StatusDot({ status }: { status: string }) {
  const color =
    status === "live" ? "bg-red-500" : status === "scheduled" ? "bg-lime" : "bg-silver";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}
