import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileClient } from "@/components/profile/ProfileClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { getProfile, isIndexableProfile } from "@/lib/public-data";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ username: string }> };

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: "Perfil", robots: { index: false, follow: false } };
  return pageMetadata({
    title: `${profile.display_name} (@${profile.username})`,
    description:
      profile.bio?.slice(0, 155) ||
      `Perfil público de ${profile.display_name} na DESAFIOS REAIS.`,
    path: `/u/${profile.username}`,
    noIndex: !isIndexableProfile(profile),
  });
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) notFound();

  return (
    <>
      {isIndexableProfile(profile) ? (
        <>
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "Person",
              name: profile.display_name,
              alternateName: profile.username,
              description: profile.bio || undefined,
              url: absoluteUrl(`/u/${profile.username}`),
              homeLocation: profile.city || undefined,
            }}
          />
          <JsonLd
            data={breadcrumbJsonLd([
              { name: "Início", path: "/" },
              { name: profile.display_name, path: `/u/${profile.username}` },
            ])}
          />
        </>
      ) : null}
      <ProfileClient initialProfile={profile} />
    </>
  );
}
