import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GlassShell } from "@/components/layout/GlassShell";
import { PageHero } from "@/components/brand/PageHero";
import { JsonLd } from "@/components/seo/JsonLd";
import { brand } from "@/lib/brand";
import { modalityPages } from "@/lib/modalities";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Modalidades — Super Mountain Kart e Gravity Kart",
  description:
    "Duas modalidades ativas na DESAFIOS REAIS: Super Mountain Kart e Gravity Kart. Veja como competir em cada uma.",
  path: "/modalidades",
  image: brand.images.gravity,
});

export default function ModalidadesPage() {
  return (
    <GlassShell bg={brand.images.gravity}>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Modalidades", path: "/modalidades" },
        ])}
      />
      <PageHero
        image={brand.images.gravity}
        eyebrow="DR KART · DR GRAVITY"
        title="Modalidades"
        subtitle="Duas formas de competir na primeira temporada."
        priority
      />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {modalityPages.map((item) => (
          <Link
            key={item.slug}
            href={`/modalidades/${item.slug}`}
            className="glass-card group relative min-h-[56vh] overflow-hidden"
          >
            <Image
              src={item.image}
              alt={item.name}
              fill
              className="object-cover transition duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-racing via-racing/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 md:p-9">
              <h2 className="font-display text-4xl tracking-wide text-white md:text-5xl">
                {item.name}
              </h2>
              <p className="mt-3 max-w-md text-sm text-silver">{item.summary}</p>
              <span className="mt-5 inline-block text-sm font-semibold text-lime">
                Ver modalidade →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </GlassShell>
  );
}
