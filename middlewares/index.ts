import type { MiddlewareHandler } from "hono"
import { getSessionCookie } from "better-auth/cookies"
import { requireAuth } from "@/middlewares/auth"
import { oauthCookiePrefix } from "@/utils/environment"
import { rawVerifyVideoBackend } from "@/services/gorbox-platform"
import type { Binding } from "@/modules/utils/interface"

export function videoOptionalAuth(): MiddlewareHandler<Binding> {
  return async (c, next) => {
    if (
      c.req.header("authorization") ||
      getSessionCookie(c.req.raw, { cookiePrefix: oauthCookiePrefix })
    )
      return requireAuth({ allowGuestOnMissingSession: true })(c, next)
    return next()
  }
}
export function videoMachineAuth(storage = false): MiddlewareHandler<Binding> {
  return async (c, next) => {
    try {
      await rawVerifyVideoBackend(c.req.raw, storage)
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "status" in error &&
        error.status === 401
      )
        c.header("WWW-Authenticate", "Bearer")
      throw error
    }
    await next()
  }
}
