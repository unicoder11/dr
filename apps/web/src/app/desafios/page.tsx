import type { Metadata } from "next";
import { DesafiosClient } from "@/components/desafios/DesafiosClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getArenas, getChallenges, getModalities } from "@/lib/public-data";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Desafios — marketplace de kart e gravity",
  description:
    "Explore desafios publicados de Super Mountain Kart e Gravity Kart. Filtre por arena e modalidade e entre na disputa.",
  path: "/desafios",
});

export default async function DesafiosPage({
  searchParams,
}: {
  searchParams: Promise<{ modality?: string; arena?: string }>;
}) {
  const params = await searchParams;
  const modality = params.modality || "";
  const arena = params.arena || "";
  const [items, modalities, arenas] = await Promise.all([
    getChallenges({
      modality: modality || undefined,
      arena: arena || undefined,
    }),
    getModalities(),
    getArenas(),
  ]);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Desafios", path: "/desafios" },
        ])}
      />
      <DesafiosClient
        initialItems={items}
        initialModalities={modalities}
        initialArenas={arenas}
        initialModality={modality}
        initialArena={arena}
      />
    </>
  );
}
