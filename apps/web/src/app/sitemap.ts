import type { MetadataRoute } from "next";
import { bsak, bsakStageHref } from "@/lib/bsak";
import { getSiteUrl } from "@/lib/site";

function entry(
  path: string,
  extras: Omit<MetadataRoute.Sitemap[number], "url"> = {},
): MetadataRoute.Sitemap[number] {
  return {
    url: `${getSiteUrl()}${path}`,
    ...extras,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    entry("/", { lastModified: now, changeFrequency: "daily", priority: 1 }),
    entry("/torneios/bsak", {
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    }),
    entry("/como-funciona", {
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }),
    entry("/sobre", { lastModified: now, changeFrequency: "monthly", priority: 0.6 }),
    entry("/contato", { lastModified: now, changeFrequency: "yearly", priority: 0.4 }),
    entry("/privacidade", {
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.2,
    }),
  ];

  const stagePages: MetadataRoute.Sitemap = bsak.classificatorias.map((stage) =>
    entry(bsakStageHref(stage.uf), {
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    }),
  );

  return [...staticPages, ...stagePages];
}
