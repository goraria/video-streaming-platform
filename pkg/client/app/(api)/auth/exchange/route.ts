import { NextRequest, NextResponse } from "next/server"
import { z } from "@gorth/structure/cores/zod"
import { resolveReturnPath } from "@gorth/structure/modules/auth/server"
import { sessionRequest } from "@/lib/auth/session"
import { openTransaction } from "@/lib/auth/crypto"
import { clearAuthStateCookie, setAppSessionCookie } from "@/lib/auth/dal"
import { clientUrl, oauthStateCookie } from "@/utils/environment"
export const runtime = "nodejs"
export async function GET(request: NextRequest) {
  let response: NextResponse
  try {
    const cookie = request.cookies.get(oauthStateCookie)?.value
    if (
      !cookie ||
      cookie.length > 8192 ||
      request.nextUrl.origin !== new URL(clientUrl).origin
    )
      throw new Error("invalid_callback")
    const result = z
      .object({
        handle: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
        session: z.object({ expiresAt: z.number() }),
        returnTo: z.string(),
      })
      .parse(
        await sessionRequest({
          operation: "exchange",
          callback: request.url,
          transaction: await openTransaction(cookie),
        })
      )
    response = NextResponse.redirect(
      new URL(resolveReturnPath(result.returnTo), clientUrl)
    )
    setAppSessionCookie(response, result.handle, result.session.expiresAt)
  } catch {
    response = NextResponse.redirect(
      new URL(
        request.nextUrl.searchParams.get("error") === "access_denied"
          ? "/?auth=cancelled"
          : "/?auth=failed",
        clientUrl
      )
    )
  }
  clearAuthStateCookie(response)
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("Referrer-Policy", "no-referrer")
  return response
}
