import type { MetadataRoute } from "next";
import { bsak, bsakStageHref } from "@/lib/bsak";
import { modalityPages } from "@/lib/modalities";
import { getLiveStreams, getRankings } from "@/lib/public-data";
import { fetchPublicJson, getSiteUrl } from "@/lib/site";

type ArenaRow = { slug: string; is_published?: boolean };
type ChallengeRow = {
  slug: string;
  status: string;
  is_demo?: boolean;
  updated_at?: string;
};
type InfluencerRow = {
  username: string;
  challenges_published?: number;
  followers_count?: number;
  total_views?: number;
};

const INDEXABLE_CHALLENGE_STATUSES = new Set([
  "published",
  "in_progress",
  "completed",
]);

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
    entry("/modalidades", {
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }),
    entry("/arenas", { lastModified: now, changeFrequency: "weekly", priority: 0.7 }),
    entry("/desafios", { lastModified: now, changeFrequency: "daily", priority: 0.8 }),
    entry("/influenciadores", {
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.5,
    }),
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

  const [arenas, challenges, influencers, rankings, streams] = await Promise.all([
    fetchPublicJson<ArenaRow[]>("/api/v1/arenas"),
    fetchPublicJson<ChallengeRow[]>("/api/v1/challenges"),
    fetchPublicJson<InfluencerRow[]>("/api/v1/influencers"),
    getRankings(),
    getLiveStreams(),
  ]);

  const modalityPagesEntries: MetadataRoute.Sitemap = modalityPages.map((item) =>
    entry(`/modalidades/${item.slug}`, {
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }),
  );

  const rankingPages: MetadataRoute.Sitemap =
    rankings.length > 0
      ? [entry("/rankings", { lastModified: now, changeFrequency: "daily", priority: 0.7 })]
      : [];

  const mediaPages: MetadataRoute.Sitemap =
    streams.length > 0
      ? [entry("/media", { lastModified: now, changeFrequency: "weekly", priority: 0.4 })]
      : [];

  const arenaPages: MetadataRoute.Sitemap = (arenas ?? [])
    .filter((arena) => arena.slug && arena.is_published !== false)
    .map((arena) =>
      entry(`/arenas/${arena.slug}`, {
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      }),
    );

  const challengePages: MetadataRoute.Sitemap = (challenges ?? [])
    .filter(
      (challenge) =>
        challenge.slug &&
        !challenge.is_demo &&
        INDEXABLE_CHALLENGE_STATUSES.has(challenge.status),
    )
    .map((challenge) =>
      entry(`/desafios/${challenge.slug}`, {
        lastModified: challenge.updated_at ? new Date(challenge.updated_at) : now,
        changeFrequency: "daily",
        priority: 0.8,
      }),
    );

  // Quality gate: skip empty/test profiles. Only creators with a public signal
  // enter the sitemap.
  const profilePages: MetadataRoute.Sitemap = (influencers ?? [])
    .filter(
      (row) =>
        row.username &&
        ((row.challenges_published ?? 0) > 0 ||
          (row.followers_count ?? 0) > 0 ||
          (row.total_views ?? 0) >= 5),
    )
    .map((row) =>
      entry(`/u/${row.username}`, {
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.45,
      }),
    );

  return [
    ...staticPages,
    ...stagePages,
    ...modalityPagesEntries,
    ...arenaPages,
    ...challengePages,
    ...rankingPages,
    ...mediaPages,
    ...profilePages,
  ];
}
