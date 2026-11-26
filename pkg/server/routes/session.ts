import { Hono } from "hono"
import { z } from "@gorth/structure/cores/zod"
import { AuthError } from "@gorth/structure/modules/auth/server"
import { getAuthRuntime } from "@/lib/auth/runtime"
import { verifyBffRequest } from "@/lib/auth/bff-signature"
import { bffSecret } from "@/utils/environment"
const router = new Hono()
const inputSchema = z.discriminatedUnion("operation", [
  z
    .object({
      operation: z.literal("start"),
      returnTo: z.string().max(2048).optional(),
      prompt: z
        .enum(["login", "create", "consent", "select_account"])
        .optional(),
    })
    .strict(),
  z
    .object({
      operation: z.literal("exchange"),
      callback: z.string().max(8192),
      transaction: z.unknown(),
    })
    .strict(),
  z
    .object({
      operation: z.literal("read"),
      handle: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
      fresh: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      operation: z.literal("logout"),
      handle: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    })
    .strict(),
])
// Timing middleware runs after Hono finalizes the actual response. Setting
// headers in the handler's finally block can miss an already-created response.
router.use("/session", async (context, next) => {
  const startedAt = performance.now()
  await next()
  const proof = context.res.headers.get("Server-Timing") ?? "proof;dur=0.0"
  context.header(
    "Server-Timing",
    `auth;dur=${(performance.now() - startedAt).toFixed(1)},${proof}`
  )
})
router.post("/session", async (context) => {
  context.header("Cache-Control", "no-store")
  try {
    const request = context.req.raw
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      return context.json({ error: "invalid_content_type" }, 415)
    const reader = request.body?.getReader()
    if (!reader) return context.json({ error: "invalid_request" }, 400)
    const parts: Uint8Array[] = []
    let size = 0
    try {
      while (true) {
        const item = await reader.read()
        if (item.done) break
        size += item.value.byteLength
        if (size > 32768) {
          await reader.cancel()
          return context.json({ error: "payload_too_large" }, 413)
        }
        parts.push(item.value)
      }
    } finally {
      reader.releaseLock()
    }
    const body = Buffer.concat(parts).toString("utf8")
    const auth = getAuthRuntime()
    const proofStartedAt = performance.now()
    await verifyBffRequest(bffSecret, request, body, auth.store.proof)
    context.header(
      "Server-Timing",
      `proof;dur=${(performance.now() - proofStartedAt).toFixed(1)}`
    )
    const payload = z
      .object({ resources: z.array(z.url()).max(8) })
      .passthrough()
      .parse(JSON.parse(body))
    const { resources, ...operation } = payload
    const sessionAuth = getAuthRuntime(resources)
    const input = inputSchema.parse(operation)
    switch (input.operation) {
      case "start":
        return context.json(
          await sessionAuth.provider.startLogin(input.returnTo, input.prompt)
        )
      case "exchange": {
        const login = await sessionAuth.provider.finishLogin(
          input.callback,
          input.transaction
        )
        return context.json({
          ...(await sessionAuth.sessions.create(login)),
          returnTo: login.returnTo,
        })
      }
      case "read": {
        const record = await sessionAuth.credentials(input.handle, input.fresh)
        return context.json({ record })
      }
      case "logout":
        return context.json({
          ...(await sessionAuth.signOut(input.handle)),
        })
    }
  } catch (error) {
    const status =
      error instanceof AuthError
        ? error.code === "rejected"
          ? 401
          : error.code === "forbidden"
            ? 403
            : 503
        : error instanceof z.ZodError || error instanceof SyntaxError
          ? 400
          : 503
    return context.json(
      { error: status === 503 ? "auth_unavailable" : "invalid_request" },
      status
    )
  }
})
export default router
