import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").toLowerCase();
  const { pathname } = request.nextUrl;
  const onAdminHost = host.startsWith("admin.");

  if (onAdminHost) {
    // everything on the admin subdomain lives under /admin
    if (pathname === "/") return NextResponse.rewrite(new URL("/admin", request.url));
    if (!pathname.startsWith("/admin")) return NextResponse.rewrite(new URL(`/admin${pathname}`, request.url));
    return NextResponse.next();
  }

  // the main site never serves admin pages (except plain localhost, for development)
  const isLocalMain = host.startsWith("localhost") || host.endsWith(".vercel.app");
  if (pathname.startsWith("/admin") && !isLocalMain) {
    return NextResponse.rewrite(new URL("/404", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|.*\\..*).*)"],
};
