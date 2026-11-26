import { AuthError } from "@gorth/structure/modules/auth/server"
import { isInsufficientScopeError } from "better-auth/oauth2"

import type { NextFunction, Request, Response } from "@/lib/http"
import {
  getVerifiedSsoUserInfo,
  verifySsoAccessTokenRequest,
} from "@/services/sso"
import {
  accessTokenCookie,
  oauthReadScope,
  oauthWriteScope,
} from "@/utils/environment"
import {
  formatSsoAuthUser,
  getAppClaim,
  type AuthUserStatus,
} from "@/utils/formatter"
import { getUserByExternalId } from "@/services/users"

const gorthAppClaim = "https://gorth.dev/claims/app"
const allowedStatus = "active"

export interface AuthUser {
  id: string
  email: string
  name: string | null
  username: string | null
  image: string | null
  status: AuthUserStatus
}

export interface AuthContext {
  authenticated: true
  verifiedBy: "single-sign-on"
  user: AuthUser
  app: Record<string, unknown> | null
  scopes: string[]
  sessionId: string | null
  localRole: string | null
}

export interface RequireAuthOptions {
  freshProfile?: boolean
  requiredScopes?: string[]
}

function getAccessToken(request: Request) {
  const authorization = request.get("authorization")
  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim()
  }
  return request.cookies?.[accessTokenCookie] ?? ""
}

export function requireAuth(options: RequireAuthOptions = {}) {
  return async (request: Request, response: Response, next: NextFunction) => {
    const accessToken = getAccessToken(request)
    if (!accessToken) {
      return response.status(401).json({ error: "missing_access_token" })
    }

    const requiredScopes =
      options.requiredScopes ??
      (["GET", "HEAD", "OPTIONS"].includes(request.method)
        ? [oauthReadScope]
        : [oauthWriteScope])

    try {
      const claims = await verifySsoAccessTokenRequest(
        request.raw,
        requiredScopes,
        accessToken,
        options
      )

      // Signature, scope and durable revocation are checked on every request.
      // Routine identity reads share a bounded cache; mutations force SSO.
      const userInfo = await getVerifiedSsoUserInfo(request.raw, accessToken)
      const remoteUser = formatSsoAuthUser(userInfo)
      const localUser = await getUserByExternalId(claims.sub)

      if (
        !remoteUser ||
        remoteUser.status !== allowedStatus ||
        (localUser &&
          (localUser.status !== allowedStatus ||
            localUser.bannedAt ||
            localUser.deletedAt))
      ) {
        return response.status(403).json({ error: "user_not_active" })
      }

      const user: AuthUser = localUser
        ? {
            id: localUser.externalUserId,
            email: localUser.email,
            name: localUser.name,
            username: localUser.username,
            image: localUser.image,
            status: localUser.status,
          }
        : remoteUser

      response.locals.auth = {
        authenticated: true,
        verifiedBy: "single-sign-on",
        user,
        app:
          getAppClaim(userInfo, gorthAppClaim) ??
          getAppClaim(claims, gorthAppClaim),
        scopes: (claims.scope ?? "").split(" ").filter(Boolean),
        sessionId: claims.sid ?? null,
        localRole: localUser?.role ?? null,
      } satisfies AuthContext

      return next()
    } catch (error) {
      if (error instanceof AuthError) {
        const status =
          error.code === "unavailable" || error.code === "invalid_configuration"
            ? 503
            : error.code === "forbidden"
              ? 403
              : 401
        return response.status(status).json({ error: error.code })
      }
      if (isInsufficientScopeError(error)) {
        const body = error.body ?? {}
        const description =
          typeof body.error_description === "string"
            ? body.error_description
            : undefined
        const scope = typeof body.scope === "string" ? body.scope : undefined
        response.setHeader(
          "WWW-Authenticate",
          `Bearer error="insufficient_scope"${scope ? `, scope="${scope}"` : ""}`
        )
        return response.status(403).json({
          error: "insufficient_scope",
          ...(description ? { description } : {}),
          ...(scope ? { scope } : {}),
        })
      }
      // Unexpected DB/transport failures are not proof that a session expired.
      // Do not log raw errors containing credentials or private payloads.
      console.error("[auth] Authentication unavailable", {
        code: "unavailable",
      })
      return response.status(503).json({ error: "auth_unavailable" })
    }
  }
}
