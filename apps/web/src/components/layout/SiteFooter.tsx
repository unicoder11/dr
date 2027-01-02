"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/lib/brand";

const HIDDEN_ON = [
  "/torneios/bsak/inscrever",
  "/cadastro",
  "/entrar",
];

export function SiteFooter() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return null;
  }
  if (pathname.startsWith("/torneios/bsak/grid/")) {
    return null;
  }

  return (
    <footer className="relative z-10 px-3 pb-24 md:px-6 md:pb-8">
      <div className="glass-pill mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3.5 text-sm text-silver md:flex-row md:items-center md:justify-between md:gap-4 md:px-5 md:py-4">
        <div className="flex items-center gap-3">
          <Image
            src={brand.logo}
            alt="DESAFIOS REAIS"
            width={140}
            height={44}
            className="logo-mark h-6 w-auto md:h-7"
          />
          <span className="hidden text-xs tracking-wide sm:inline">
            O SEU DESAFIO. A SUA HISTÓRIA.
          </span>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-sm md:gap-x-5">
          <Link href="/sobre" className="hover:text-lime">
            Sobre
          </Link>
          <Link href="/como-funciona" className="hover:text-lime">
            Como funciona
          </Link>
          <Link href="/torneios/bsak#agenda" className="hover:text-lime">
            BSAK · Etapas
          </Link>
          <Link href="/contato" className="hover:text-lime">
            Contato
          </Link>
          <a
            href={brand.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-lime"
          >
            Instagram
          </a>
          <Link href="/privacidade" className="hover:text-lime">
            Privacidade
          </Link>
        </div>
      </div>
    </footer>
  );
}
