import type { Metadata } from "next";
import { RankingsClient } from "@/components/rankings/RankingsClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getModalities, getRankings } from "@/lib/public-data";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const items = await getRankings();
  return pageMetadata({
    title: "Rankings — temporada DESAFIOS REAIS",
    description:
      "Ranking oficial da temporada: pontos, vitórias e participações por modalidade.",
    path: "/rankings",
    noIndex: items.length === 0,
  });
}

export default async function RankingsPage() {
  const [items, modalities] = await Promise.all([getRankings(), getModalities()]);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Rankings", path: "/rankings" },
        ])}
      />
      <RankingsClient initialItems={items} modalities={modalities} />
    </>
  );
}
