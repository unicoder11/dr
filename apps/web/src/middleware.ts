import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const HIDDEN_PREFIXES = [
  "/modalidades",
  "/arenas",
  "/arena",
  "/desafios",
  "/rankings",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }

  const match = pathname.match(/^\/torneios\/bsak\/([^/]+)$/);
  if (!match) return NextResponse.next();

  const uf = match[1];
  if (/^[a-z]{2}$/.test(uf)) {
    const url = request.nextUrl.clone();
    url.pathname = `/torneios/bsak/${uf.toUpperCase()}`;
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/torneios/bsak/:uf",
    "/modalidades",
    "/modalidades/:path*",
    "/arenas",
    "/arenas/:path*",
    "/arena",
    "/desafios",
    "/desafios/:path*",
    "/rankings",
  ],
};
