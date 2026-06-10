import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { ensureAuthEnv } from "@/lib/deployment";
import { SUPERADMIN_ROLE_SLUG } from "@/lib/constants";
import { NextResponse } from "next/server";

ensureAuthEnv();

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const pathname = nextUrl.pathname;

  if (pathname === "/") {
    return NextResponse.redirect(
      new URL(isLoggedIn ? "/dashboard" : "/login", nextUrl)
    );
  }

  if (pathname.startsWith("/login")) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }
    return NextResponse.next();
  }

  if (!isLoggedIn) {
    const callbackUrl = encodeURIComponent(pathname + nextUrl.search);
    return NextResponse.redirect(
      new URL(`/login?callbackUrl=${callbackUrl}`, nextUrl)
    );
  }

  if (pathname.startsWith("/admin")) {
    const roleSlug = req.auth?.user?.role?.slug;
    if (roleSlug !== SUPERADMIN_ROLE_SLUG) {
      return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
