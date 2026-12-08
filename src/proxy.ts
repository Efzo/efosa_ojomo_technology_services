import { adminIdleTimeoutMs, adminSessionExpired } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const publicAdminRoutes = ["/admin/login", "/admin/setup", "/admin/forgot-password", "/admin/reset-password"];
  if (!request.nextUrl.pathname.startsWith("/admin") || publicAdminRoutes.includes(request.nextUrl.pathname)) return NextResponse.next();
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return NextResponse.redirect(new URL("/admin/login", request.url));
  if (adminSessionExpired(token)) return NextResponse.redirect(new URL(`/admin/login?reason=idle&minutes=${adminIdleTimeoutMs(token.idleTimeoutMinutes) / 60_000}`, request.url));
  if (process.env.DEMO_MODE !== "true") {
    try {
      const user = typeof token.email === "string" ? await prisma.user.findUnique({ where: { email: token.email }, select: { id: true } }) : null;
      if (!user) return NextResponse.redirect(new URL("/admin/login", request.url));
    } catch {
      return new NextResponse("Unable to verify your admin session right now. Please try again shortly.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
