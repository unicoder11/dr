import type {
  Arena,
  Challenge,
  InfluencerRow,
  LiveStream,
  Modality,
  Participant,
  PublicProfile,
  RankingEntry,
} from "@/lib/api";
import { fetchPublicJson } from "@/lib/site";

export async function getArenas() {
  return (await fetchPublicJson<Arena[]>("/api/v1/arenas")) ?? [];
}

export async function getArena(slug: string) {
  return fetchPublicJson<Arena>(`/api/v1/arenas/${encodeURIComponent(slug)}`);
}

export async function getModalities() {
  return (await fetchPublicJson<Modality[]>("/api/v1/modalities")) ?? [];
}

export async function getChallenges(params?: { modality?: string; arena?: string }) {
  const q = new URLSearchParams();
  if (params?.modality) q.set("modality", params.modality);
  if (params?.arena) q.set("arena", params.arena);
  const qs = q.toString();
  return (await fetchPublicJson<Challenge[]>(`/api/v1/challenges${qs ? `?${qs}` : ""}`)) ?? [];
}

export async function getChallenge(slug: string) {
  return fetchPublicJson<Challenge>(`/api/v1/challenges/${encodeURIComponent(slug)}`);
}

export async function getParticipants(slug: string) {
  return (
    (await fetchPublicJson<Participant[]>(
      `/api/v1/challenges/${encodeURIComponent(slug)}/participants`,
    )) ?? []
  );
}

export async function getRankings(modality?: string) {
  const q = new URLSearchParams();
  if (modality) q.set("modality", modality);
  const qs = q.toString();
  return (await fetchPublicJson<RankingEntry[]>(`/api/v1/rankings${qs ? `?${qs}` : ""}`)) ?? [];
}

export async function getProfile(username: string) {
  return fetchPublicJson<PublicProfile>(`/api/v1/users/${encodeURIComponent(username)}`);
}

export async function getInfluencers() {
  return (await fetchPublicJson<InfluencerRow[]>("/api/v1/influencers")) ?? [];
}

export async function getLiveStreams() {
  return (await fetchPublicJson<LiveStream[]>("/api/v1/live")) ?? [];
}

export function isIndexableChallenge(challenge: Challenge) {
  return (
    !challenge.is_demo &&
    ["published", "in_progress", "completed"].includes(challenge.status)
  );
}

const DEFAULT_ACHIEVEMENTS = new Set(["first-steps"]);

export function isIndexableProfile(profile: PublicProfile) {
  const earned = (profile.achievements ?? []).some(
    (item) => !DEFAULT_ACHIEVEMENTS.has(item.slug),
  );
  return Boolean(
    profile.bio?.trim() ||
      profile.city?.trim() ||
      profile.followers_count > 0 ||
      earned,
  );
}
