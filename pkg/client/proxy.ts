import { NextResponse, type NextRequest } from "next/server"
import { publicPrefixes } from "@/utils/constant"
import { sessionAppCookie } from "@/utils/environment"
import { isPublicRoute } from "@/utils/formatter"

// This is an optimistic navigation gate, not authorization. The DAL, API
// routes and AuthGuard validate the live DB session and current permissions.
// Never make a self-fetch to /auth/me on every page/RSC prefetch.
export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isPageRequest =
    request.headers.get("sec-fetch-mode") === "navigate" ||
    request.headers.get("accept")?.includes("text/html") ||
    request.headers.has("rsc")
  if (!isPageRequest) return NextResponse.next()

  const isAuthRoute = pathname === "/auth" || pathname.startsWith("/auth/")
  const protectedRoute =
    !isPublicRoute(pathname, publicPrefixes) &&
    !isAuthRoute &&
    !pathname.startsWith("/.well-known/")
  const hasAppSession = /^[A-Za-z0-9_-]{43}$/.test(
    request.cookies.get(sessionAppCookie)?.value ?? ""
  )
  if (!hasAppSession && protectedRoute)
    return NextResponse.redirect(new URL("/", request.url))
  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
