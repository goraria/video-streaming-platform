import "server-only"
import { cookies } from "next/headers"
import type { NextResponse } from "next/server"
import {
  AuthError,
  assertMutationOrigin,
} from "@gorth/structure/modules/auth/server"
import { recordSchema, sessionRequest } from "@/lib/auth/session"
import { z } from "@gorth/structure/cores/zod"
import {
  nodeEnv,
  clientUrl,
  accessTokenCookie,
  refreshTokenCookie,
  sessionAppCookie,
  oauthStateCookie,
  oauthCodeVerifierCookie,
  oauthNonceCookie,
  oauthIssuerCookie,
  oauthReturnToCookie,
} from "@/utils/environment"
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: nodeEnv === "production",
  path: "/",
}
export async function sessionHandle() {
  const handle = (await cookies()).get(sessionAppCookie)?.value ?? ""
  return /^[A-Za-z0-9_-]{43}$/.test(handle) ? handle : null
}
export async function readSession(fresh = false) {
  const handle = await sessionHandle()
  if (!handle) return null
  try {
    const result = await sessionRequest<unknown>({
      operation: "read",
      handle,
      fresh,
    })
    return z.object({ record: recordSchema.nullable() }).parse(result).record
  } catch (error) {
    if (error instanceof AuthError && error.code === "rejected") return null
    throw new AuthError("unavailable")
  }
}
export async function verifySession(fresh = false) {
  const record = await readSession(fresh)
  if (!record) return null
  const { name, email, username, image } = record.user
  // The Video API and shared services link identities using SSO sub, not local UUID.
  return {
    user: { id: record.subject, name, email, username, image },
    sso_sub: record.subject,
    email,
    expires_at: record.expiresAt,
  }
}
export async function getUser(fresh = false) {
  return (await verifySession(fresh))?.user ?? null
}
export async function getSessionAccessToken(fresh = false) {
  return (await readSession(fresh))?.credentials.accessToken ?? null
}
export async function requireProxyToken(request: Request) {
  const mutation = !["GET", "HEAD", "OPTIONS"].includes(request.method)
  if (mutation)
    assertMutationOrigin(request.headers, [new URL(clientUrl).origin])
  return getSessionAccessToken(mutation)
}
export async function authorizeProxy(request: Request) {
  try {
    const token = await requireProxyToken(request)
    return token
      ? { token, response: null }
      : {
          token: null,
          response: Response.json(
            { error: "unauthorized" },
            { status: 401, headers: { "Cache-Control": "no-store" } }
          ),
        }
  } catch (error) {
    const forbidden =
      error instanceof AuthError &&
      (error.code === "forbidden" || error.code === "rejected")
    return {
      token: null,
      response: Response.json(
        { error: forbidden ? "invalid_origin" : "auth_unavailable" },
        {
          status: forbidden ? 403 : 503,
          headers: { "Cache-Control": "no-store" },
        }
      ),
    }
  }
}
export function setAppSessionCookie(
  response: NextResponse,
  handle: string,
  expiresAt: number
) {
  response.cookies.set(sessionAppCookie, handle, {
    ...cookieOptions,
    expires: new Date(expiresAt),
  })
}
export function setAuthTokenCookies(
  response: NextResponse,
  record: z.infer<typeof recordSchema>
) {
  response.cookies.set(accessTokenCookie, record.credentials.accessToken, {
    ...cookieOptions,
    expires: new Date(
      Math.min(record.expiresAt, record.credentials.accessExpiresAt)
    ),
  })
  response.cookies.set(
    refreshTokenCookie,
    record.credentials.refreshToken ?? "",
    {
      ...cookieOptions,
      expires: record.credentials.refreshToken
        ? new Date(record.expiresAt)
        : new Date(0),
    }
  )
}
export function clearAuthStateCookie(response: NextResponse) {
  for (const name of [
    oauthStateCookie,
    oauthCodeVerifierCookie,
    oauthReturnToCookie,
    oauthIssuerCookie,
    oauthNonceCookie,
  ])
    response.cookies.set(name, "", {
      ...cookieOptions,
      path: "/auth",
      maxAge: 0,
    })
}
export function clearAppAuthCookies(response: NextResponse) {
  for (const name of [
    sessionAppCookie,
    accessTokenCookie,
    refreshTokenCookie,
    "app-session",
    "gorth-access-token",
    "gorth-refresh-token",
    "gorth-app",
    "sb-access-auth-token",
    "sb-refresh-auth-token",
  ])
    response.cookies.set(name, "", { ...cookieOptions, maxAge: 0 })
  clearAuthStateCookie(response)
}
export { cookieOptions }
