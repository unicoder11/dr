import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChallengePublicClient } from "@/components/challenge/ChallengePublicClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getChallenge, getParticipants, isIndexableChallenge } from "@/lib/public-data";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const challenge = await getChallenge(slug);
  if (!challenge) {
    return { title: "Desafio", robots: { index: false, follow: false } };
  }
  return pageMetadata({
    title: `${challenge.title} — ${challenge.modality_name}`,
    description:
      challenge.description?.slice(0, 155) ||
      `Desafio de ${challenge.modality_name} em ${challenge.arena_name}.`,
    path: `/desafios/${challenge.slug}`,
    image: challenge.cover_url,
    noIndex: !isIndexableChallenge(challenge),
  });
}

export default async function ChallengePublicPage({ params }: Props) {
  const { slug } = await params;
  const challenge = await getChallenge(slug);
  if (!challenge) notFound();
  const participants = await getParticipants(slug);

  return (
    <>
      {isIndexableChallenge(challenge) ? (
        <>
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "SportsEvent",
              name: challenge.title,
              description: challenge.description,
              sport: challenge.modality_name,
              startDate: challenge.starts_at,
              endDate: challenge.ends_at || undefined,
              eventStatus:
                challenge.status === "completed"
                  ? "https://schema.org/EventCompleted"
                  : "https://schema.org/EventScheduled",
              location: {
                "@type": "Place",
                name: challenge.arena_name,
              },
              organizer: {
                "@type": "Person",
                name: challenge.creator_username,
                url: absoluteUrl(`/u/${challenge.creator_username}`),
              },
              url: absoluteUrl(`/desafios/${challenge.slug}`),
            }}
          />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "Início", path: "/" },
              { name: "Desafios", path: "/desafios" },
              { name: challenge.title, path: `/desafios/${challenge.slug}` },
            ])}
          />
        </>
      ) : null}
      <ChallengePublicClient
        slug={challenge.slug}
        initialChallenge={challenge}
        initialParticipants={participants}
      />
    </>
  );
}
