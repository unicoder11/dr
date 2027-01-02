import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/app",
          "/app/",
          "/admin",
          "/admin/",
          "/ops",
          "/ops/",
          "/entrar",
          "/cadastro",
          "/recuperar-senha",
          "/redefinir-senha",
          "/desafios",
          "/desafios/",
          "/modalidades",
          "/modalidades/",
          "/arenas",
          "/arenas/",
          "/arena",
          "/rankings",
          "/torneios/bsak/inscrever",
          "/torneios/bsak/grid",
          "/torneios/bsak/grid/",
          "/api/",
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
