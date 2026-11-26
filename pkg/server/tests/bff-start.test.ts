import { beforeEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { verifyBffRequest } from "../../client/lib/auth/bff-signature"

const fixture = vi.hoisted(() => ({
  secret: "fixture-only-bff-secret-at-least-32-bytes",
  encryptionKey: "fixture-only-encryption-key-at-least-32-bytes",
  unavailable: false,
  calls: [] as {
    url: URL
    body: string
    headers: Record<string, string>
    redirect?: string
  }[],
}))

vi.mock("@/utils/environment", () => ({
  nodeEnv: "production",
  clientUrl: "https://video.example.test",
  serverUrl: "https://video-api.example.test",
  resourceInteractionServerUrl: "https://resource.example.test",
  notificationCenterServerUrl: "https://notify.example.test",
  mediaStorageServerUrl: "https://media.example.test",
  discoveryEngineServerUrl: "https://discovery.example.test",
  ssoOAuthClientId: "video",
  oauthStateCookie: "gorth.oauth_state",
  get bffSecret() {
    return fixture.secret
  },
  get authSecret() {
    return fixture.encryptionKey
  },
}))

vi.mock("@/utils/fetcher", () => ({
  async fetcher(input: (typeof fixture.calls)[number]) {
    fixture.calls.push(input)
    if (fixture.unavailable)
      throw new Error("transport error with private-payload-must-not-be-logged")
    return {
      status: 200,
      data: {
        url: "https://sso.example.test/auth/oauth2/authorize",
        transaction: {
          state: "a".repeat(43),
          verifier: "b".repeat(43),
          nonce: "c".repeat(43),
          issuer: "https://sso.example.test/auth",
          clientId: "video",
          redirectUri: "https://video.example.test/auth/exchange",
          returnTo: "/feed/video",
          expiresAt: Date.now() + 300_000,
        },
      },
    }
  },
}))

import { GET } from "../../client/app/(api)/auth/start/route"
import { openTransaction } from "../../client/lib/auth/crypto"

beforeEach(() => {
  fixture.secret = "fixture-only-bff-secret-at-least-32-bytes"
  fixture.encryptionKey = "fixture-only-encryption-key-at-least-32-bytes"
  fixture.unavailable = false
  fixture.calls = []
  vi.spyOn(console, "error").mockImplementation(() => {})
})

it.each(["", "short-fixture-key"])(
  "fails closed before contacting Hono when the BFF secret is invalid (%s)",
  async (secret) => {
    fixture.secret = secret
    const response = await GET(
      new NextRequest(
        "https://video.example.test/auth/start?returnTo=%2Ffeed%2Fvideo"
      )
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: "auth_unavailable" })
    expect(response.headers.get("Cache-Control")).toBe("no-store")
    expect(fixture.calls).toHaveLength(0)
    expect(console.error).toHaveBeenCalledWith("[auth/start]", {
      stage: "session_start",
      code: "invalid_configuration",
    })
  }
)

it.each([
  ["sign-in", "select_account"],
  ["", "select_account"],
  ["unknown", "select_account"],
  ["sign-up", "create"],
  ["register", "create"],
])("starts %s through the signed Hono boundary", async (mode, prompt) => {
  const response = await GET(
    new NextRequest(
      `https://video.example.test/auth/start?returnTo=%2Ffeed%2Fvideo&mode=${mode}`
    )
  )
  expect(response.status).toBe(307)
  expect(response.headers.get("Location")).toBe(
    "https://sso.example.test/auth/oauth2/authorize"
  )
  expect(response.headers.get("Cache-Control")).toBe("no-store")
  expect(response.headers.get("Referrer-Policy")).toBe("no-referrer")
  const call = fixture.calls[0]!
  expect(call.url.href).toBe("https://video-api.example.test/auth/session")
  expect(call.redirect).toBe("error")
  expect(call.headers.Origin).toBe("https://video.example.test")
  expect(JSON.parse(call.body)).toEqual({
    operation: "start",
    returnTo: "/feed/video",
    ...(prompt ? { prompt } : {}),
    resources: [
      "https://video-api.example.test",
      "https://resource.example.test",
      "https://notify.example.test",
      "https://discovery.example.test",
      "https://media.example.test",
    ],
  })
  await verifyBffRequest(
    fixture.secret,
    new Request(call.url, {
      method: "POST",
      body: call.body,
      headers: call.headers,
    }),
    call.body,
    { consume: async () => true }
  )
  const transactionCookie = response.cookies.get("gorth.oauth_state")!
  expect(await openTransaction(transactionCookie.value)).toMatchObject({
    state: "a".repeat(43),
    verifier: "b".repeat(43),
    nonce: "c".repeat(43),
    returnTo: "/feed/video",
  })
  const cookieHeader = response.headers.getSetCookie().join(";")
  expect(cookieHeader).toContain("HttpOnly")
  expect(cookieHeader).toContain("Secure")
  expect(cookieHeader).toContain("Path=/auth")
  expect(cookieHeader).not.toContain("b".repeat(43))
})

it("does not expose raw transport errors in logs or the browser response", async () => {
  fixture.unavailable = true
  const response = await GET(
    new NextRequest("https://video.example.test/auth/start")
  )
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: "auth_unavailable" })
  expect(console.error).toHaveBeenCalledWith("[auth/start]", {
    stage: "session_start",
    code: "unavailable",
  })
})

it("diagnoses transaction encryption separately from the signed Hono call", async () => {
  fixture.encryptionKey = ""
  const response = await GET(
    new NextRequest("https://video.example.test/auth/start")
  )
  expect(response.status).toBe(503)
  expect(fixture.calls).toHaveLength(1)
  expect(response.headers.getSetCookie()).toHaveLength(0)
  expect(console.error).toHaveBeenCalledWith("[auth/start]", {
    stage: "transaction_cookie",
    code: "invalid_configuration",
  })
})

it("rejects a foreign app origin before calling the internal endpoint", async () => {
  const response = await GET(
    new NextRequest("https://foreign.example.test/auth/start")
  )
  expect(response.status).toBe(400)
  expect(fixture.calls).toHaveLength(0)
})
