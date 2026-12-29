/** Canonical public origin. Apex `desafiosreais.com` redirects to www. */
export const DEFAULT_SITE_URL = "https://www.desafiosreais.com";

export function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && !raw.includes("localhost")) {
    return raw.replace(/\/$/, "");
  }
  if (process.env.NODE_ENV === "production") {
    return DEFAULT_SITE_URL;
  }
  return (raw || "http://localhost:3000").replace(/\/$/, "");
}

export function getApiBaseUrl() {
  const explicit =
    process.env.API_INTERNAL_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
  if (explicit && !explicit.includes("localhost")) {
    return explicit.replace(/\/$/, "");
  }
  const site = getSiteUrl();
  if (!site.includes("localhost")) {
    return site;
  }
  return (explicit || "http://localhost:8080").replace(/\/$/, "");
}

export async function fetchPublicJson<T>(path: string): Promise<T | null> {
  const url = `${getApiBaseUrl()}${path}`;
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
