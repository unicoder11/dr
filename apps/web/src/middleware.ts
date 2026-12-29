import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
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
  matcher: ["/torneios/bsak/:uf"],
};
