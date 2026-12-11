import "server-only"
import { Hono } from "hono"

import { HTTPException } from "hono/http-exception"
import { methodNotAllowed } from "hono/method-not-allowed"
import type { ContentfulStatusCode } from "hono/utils/http-status"
import { configureHono } from "@gorth-com/principle/configs/hono"
import { ZodError } from "@gorth-com/structure/cores/zod"
import { appUrl, isProduction, rateLimitEnabled } from "@/utils/environment"
import { createDatabaseRateLimitStore } from "@/models/rate-limit"

import type { Binding } from "@/modules/utils/interface"
import { CrudError, getDatabaseError } from "@/database/crud"
import type { MiddlewareHandler, ErrorHandler, NotFoundHandler } from "hono"
import { every } from "hono/combine"

import { after } from "next/server"
import { rawEnqueueBackgroundJob } from "@/services/background"
const background: MiddlewareHandler<Binding> = async (context, next) => {
  await next()
  if (
    context.res.ok &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(context.req.method) &&
    !context.req.path.startsWith("/auth/")
  ) {
    after(async () => {
      try {
        await rawEnqueueBackgroundJob()
      } catch {
        console.error(
          "[background] enqueue_failed; outbox retained for recovery"
        )
      }
    })
  }
}

const policies = new Hono()
configureHono(policies, {
  development: !isProduction,
  logger: false, // OAuth callback URLs contain authorization codes.
  cors: false,
  csrf: {
    origin: (origin) => Boolean(appUrl) && origin === new URL(appUrl).origin,
    skip: (context) =>
      (context.req.path.startsWith("/auth/") &&
        context.req.path !== "/auth/sync-user") ||
      context.req.header("authorization")?.startsWith("Bearer ") === true,
  },
  rateLimit: rateLimitEnabled
    ? {
        store: createDatabaseRateLimitStore(),
        // Forwarded IP headers require a deployment-specific trust policy.
        // Default to a conservative shared bucket instead of trusting user input.
        keyGenerator: () => "video",
        skip: (context) => ["/health", "/internal/health"].includes(context.req.path),
      }
    : false,
  bodyLimit: {
    maxSize: 50 * 1024 * 1024,
    onError: (context) => context.json({ error: "payload_too_large" }, 413),
  },
  compress: false,
  etag: false,
})
const noStore: MiddlewareHandler<Binding> = async (context, next) => {
  await next()
  context.header("Cache-Control", "no-store")
}
export const http: MiddlewareHandler<Binding> = every(
  background,
  ...policies.routes.map((route) => route.handler),
  noStore
)
export const httpError: ErrorHandler = (error, context) => {
  if (error instanceof HTTPException) return error.getResponse()
  if (error instanceof ZodError)
    return context.json(
      { error: "validation_failed", issues: error.issues },
      400
    )
  if (error instanceof CrudError)
    return context.json(
      { error: error.code, message: error.message },
      error.status as ContentfulStatusCode
    )
  const code = getDatabaseError(error)
  if (code === "23505") return context.json({ error: "resource_conflict" }, 409)
  if (code === "23503")
    return context.json({ error: "foreign_key_conflict" }, 409)
  if (["23502", "23514", "22P02", "22P03"].includes(code))
    return context.json({ error: "invalid_resource_data" }, 400)
  if (error instanceof SyntaxError)
    return context.json({ error: "invalid_json" }, 400)
  return context.json({ error: "internal_server_error" }, 500)
}
export const httpNotFound: NotFoundHandler = (context) =>
  context.json({ error: "not_found" }, 404)
export function httpMethods(app: Hono) {
  return methodNotAllowed({
    app,
    onMethodNotAllowed: (context, methods) =>
      context.json({ error: "method_not_allowed" }, 405, {
        Allow: methods.join(", "),
      }),
  })
}
