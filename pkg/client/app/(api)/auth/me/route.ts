import { NextRequest, NextResponse } from "next/server"
import {
  AuthError,
  assertMutationOrigin,
} from "@gorth/structure/modules/auth/server"
import { sessionRequest } from "@/lib/auth/session"
import {
  readSession,
  sessionHandle,
  clearAppAuthCookies,
  setAuthTokenCookies,
} from "@/lib/auth/dal"
import { clientUrl } from "@/utils/environment"
export const runtime = "nodejs"
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
}
export async function GET(request: NextRequest) {
  const startedAt = performance.now()
  const timingHeaders = () => ({
    ...headers,
    "Server-Timing": `auth;dur=${(performance.now() - startedAt).toFixed(1)}`,
  })
  try {
    const record = await readSession(
      request.nextUrl.searchParams.get("fresh") === "1"
    )
    const user = record
      ? {
          id: record.subject,
          name: record.user.name,
          email: record.user.email,
          username: record.user.username,
          image: record.user.image,
        }
      : null
    const response = NextResponse.json(
      { user, session: record ? { user, expiresAt: record.expiresAt } : null },
      { status: user ? 200 : 401, headers: timingHeaders() }
    )
    if (record) setAuthTokenCookies(response, record)
    else clearAppAuthCookies(response)
    return response
  } catch {
    return NextResponse.json(
      { user: null, error: "auth_unavailable" },
      { status: 503, headers: timingHeaders() }
    )
  }
}
export async function DELETE(request: NextRequest) {
  try {
    assertMutationOrigin(request.headers, [new URL(clientUrl).origin])
  } catch {
    return NextResponse.json(
      { error: "invalid_origin" },
      { status: 403, headers }
    )
  }
  try {
    const handle = await sessionHandle()
    const result = handle
      ? await sessionRequest<{ remoteRevoked: boolean }>({
          operation: "logout",
          handle,
        })
      : { remoteRevoked: true }
    const response = NextResponse.json({ user: null }, { headers })
    response.headers.set(
      "X-Gorth-Revocation",
      result.remoteRevoked ? "confirmed" : "pending"
    )
    clearAppAuthCookies(response)
    return response
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof AuthError ? error.code : "auth_unavailable" },
      { status: 503, headers }
    )
  }
}
