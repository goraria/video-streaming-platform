import { NextRequest, NextResponse } from "next/server"
import { z } from "@gorth/structure/cores/zod"
import {
  AuthError,
  loginTransactionSchema,
} from "@gorth/structure/modules/auth/server"
import { sessionRequest } from "@/lib/auth/session"
import { sealTransaction } from "@/lib/auth/crypto"
import { cookieOptions } from "@/lib/auth/dal"
import { clientUrl, oauthStateCookie } from "@/utils/environment"
export const runtime = "nodejs"
export async function GET(request: NextRequest) {
  let stage = "origin"
  try {
    if (request.nextUrl.origin !== new URL(clientUrl).origin)
      return new NextResponse(null, { status: 400 })
    const mode = request.nextUrl.searchParams.get("mode")
    stage = "session_start"
    const login = z
      .object({ url: z.url(), transaction: loginTransactionSchema })
      .parse(
        await sessionRequest({
          operation: "start",
          returnTo:
            request.nextUrl.searchParams.get("returnTo") ??
            request.nextUrl.searchParams.get("redirect") ??
            "/",
          prompt:
            mode === "sign-up" || mode === "register"
              ? "create"
              : "select_account",
        })
      )
    const response = NextResponse.redirect(login.url)
    stage = "transaction_cookie"
    response.cookies.set(
      oauthStateCookie,
      await sealTransaction(
        { ...login.transaction },
        login.transaction.expiresAt
      ),
      { ...cookieOptions, path: "/auth", maxAge: 120 }
    )
    response.headers.set("Cache-Control", "no-store")
    response.headers.set("Referrer-Policy", "no-referrer")
    return response
  } catch (error) {
    // Raw transport errors may contain signatures, cookies or OAuth payloads.
    // Log only the boundary and the shared, non-sensitive error category.
    console.error("[auth/start]", {
      stage,
      code: error instanceof AuthError ? error.code : "unavailable",
    })
    return NextResponse.json(
      { error: "auth_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }
}
