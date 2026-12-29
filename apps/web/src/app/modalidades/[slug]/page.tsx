import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/Glass";
import { GlassShell } from "@/components/layout/GlassShell";
import { getModalityPage, modalityPages } from "@/lib/modalities";
import { getChallenges } from "@/lib/public-data";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";
import { ChallengeCard } from "@/components/challenge/ChallengeCard";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export function generateStaticParams() {
  return modalityPages.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const modality = getModalityPage(slug);
  if (!modality) return { title: "Modalidade", robots: { index: false, follow: false } };
  return pageMetadata({
    title: modality.title,
    description: modality.description,
    path: `/modalidades/${modality.slug}`,
    image: modality.image,
  });
}

export default async function ModalidadeDetailPage({ params }: Props) {
  const { slug } = await params;
  const modality = getModalityPage(slug);
  if (!modality) notFound();
  const challenges = await getChallenges({ modality: modality.slug });

  return (
    <GlassShell bg={modality.image}>
      <JsonLd data={faqJsonLd(modality.faqs)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Modalidades", path: "/modalidades" },
          { name: modality.name, path: `/modalidades/${modality.slug}` },
        ])}
      />
      <section className="relative overflow-hidden rounded-2xl border border-white/10">
        <div className="relative min-h-[240px] w-full md:min-h-[320px]">
          <Image
            src={modality.image}
            alt={modality.name}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-racing via-racing/70 to-transparent" />
        </div>
        <div className="absolute inset-0 flex flex-col justify-end p-5 md:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-lime">
            {modality.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-4xl uppercase tracking-wide text-white md:text-6xl">
            {modality.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-silver md:text-base">{modality.summary}</p>
        </div>
      </section>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        {modality.body.map((paragraph) => (
          <p key={paragraph} className="mt-3 max-w-3xl text-sm leading-relaxed text-silver first:mt-0 md:text-base">
            {paragraph}
          </p>
        ))}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={`/desafios?modality=${modality.slug}`}>Ver desafios</Button>
          <Button href="/torneios/bsak" variant="ghost">
            Ver BSAK
          </Button>
        </div>
      </GlassPanel>

      <GlassPanel className="mt-4 !rounded-2xl p-5 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime">FAQ</p>
        <h2 className="mt-2 font-display text-3xl text-white">{modality.name}</h2>
        <ul className="mt-5 space-y-4">
          {modality.faqs.map((item) => (
            <li key={item.q} className="border-b border-white/10 pb-4 last:border-0">
              <p className="font-display text-xl text-white">{item.q}</p>
              <p className="mt-1.5 text-sm text-silver">{item.a}</p>
            </li>
          ))}
        </ul>
      </GlassPanel>

      <section className="mt-4">
        <h2 className="font-display text-3xl text-white">Desafios publicados</h2>
        <div className="mt-4 grid gap-4">
          {challenges.length === 0 && (
            <p className="text-sm text-silver">Nenhum desafio publicado nesta modalidade agora.</p>
          )}
          {challenges.slice(0, 6).map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>
        <p className="mt-4 text-sm">
          <Link href="/modalidades" className="text-silver hover:text-lime">
            ← Todas as modalidades
          </Link>
        </p>
      </section>
    </GlassShell>
  );
}
