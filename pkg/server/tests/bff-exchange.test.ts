import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { AuthError } from "@gorth/structure/modules/auth/server"

const fixture = vi.hoisted(() => ({
  secret: "fixture-only-bff-secret-at-least-32-bytes",
  handle: "a".repeat(43),
  returnTo: "/feed/video",
  unavailable: false,
  calls: [] as {
    url: URL
    body: string
    headers: Record<string, string>
  }[],
}))

vi.mock("@/utils/environment", () => ({
  nodeEnv: "production",
  clientUrl: "https://video.example.test",
  serverUrl: "https://video-api.example.test",
  resourceInteractionServerUrl: undefined,
  notificationCenterServerUrl: undefined,
  mediaStorageServerUrl: undefined,
  discoveryEngineServerUrl: undefined,
  bffSecret: fixture.secret,
  authSecret: "fixture-only-encryption-key-at-least-32-bytes",
  ssoOAuthClientId: "video",
  oauthStateCookie: "gorth.oauth_state",
  oauthCodeVerifierCookie: "gorth.oauth_verifier",
  oauthNonceCookie: "gorth.oauth_nonce",
  oauthIssuerCookie: "gorth.oauth_issuer",
  oauthReturnToCookie: "gorth.oauth_return",
  sessionAppCookie: "gorth.session_app",
}))

vi.mock("@/utils/fetcher", () => ({
  async fetcher(input: (typeof fixture.calls)[number]) {
    fixture.calls.push(input)
    if (fixture.unavailable) throw new AuthError("unavailable")
    return {
      status: 200,
      data: {
        handle: fixture.handle,
        session: { expiresAt: Date.now() + 600_000 },
        returnTo: fixture.returnTo,
      },
    }
  },
}))

import { GET } from "../../client/app/(api)/auth/exchange/route"
import { sealTransaction } from "../../client/lib/auth/crypto"
import { verifyBffRequest } from "../../client/lib/auth/bff-signature"

const callback =
  "https://video.example.test/auth/exchange?code=fixture&state=fixture"
const transaction = () => ({
  state: "b".repeat(43),
  verifier: "c".repeat(43),
  nonce: "d".repeat(43),
  issuer: "https://sso.example.test/auth",
  clientId: "video",
  redirectUri: "https://video.example.test/auth/exchange",
  returnTo: "/feed/video",
  expiresAt: Date.now() + 300_000,
})

async function request(url = callback, expiresAt = Date.now() + 300_000) {
  const cookie = await sealTransaction(transaction(), expiresAt)
  return new NextRequest(url, {
    headers: { Cookie: `gorth.oauth_state=${cookie}` },
  })
}

beforeEach(() => {
  fixture.handle = "a".repeat(43)
  fixture.returnTo = "/feed/video"
  fixture.unavailable = false
  fixture.calls = []
})
afterEach(() => vi.useRealTimers())

it("exchanges the sealed transaction through signed Hono and sets only an opaque app handle", async () => {
  const response = await GET(await request())
  expect(response.status).toBe(307)
  expect(response.headers.get("Location")).toBe(
    "https://video.example.test/feed/video"
  )
  expect(response.headers.get("Cache-Control")).toBe("no-store")
  expect(response.headers.get("Referrer-Policy")).toBe("no-referrer")
  expect(fixture.calls).toHaveLength(1)
  const call = fixture.calls[0]!
  expect(JSON.parse(call.body)).toMatchObject({
    operation: "exchange",
    callback,
    transaction: { verifier: "c".repeat(43), nonce: "d".repeat(43) },
    resources: ["https://video-api.example.test"],
  })
  await verifyBffRequest(
    fixture.secret,
    new Request(call.url, {
      method: "POST",
      headers: call.headers,
      body: call.body,
    }),
    call.body,
    { consume: async () => true }
  )
  const cookies = response.headers.getSetCookie().join(";")
  expect(cookies).toContain(`gorth.session_app=${fixture.handle}`)
  expect(cookies).toContain("HttpOnly")
  expect(cookies).toContain("Secure")
  expect(cookies).toContain("gorth.oauth_state=; Path=/auth; Max-Age=0")
  expect(cookies).not.toContain("c".repeat(43))
  expect(cookies).not.toContain("access_token")
  expect(cookies).not.toContain("refresh_token")
})

it.each(["missing", "tampered", "expired", "foreign"])(
  "rejects a %s callback transaction before contacting Hono",
  async (kind) => {
    const expiresAt = Date.now() + 300_000
    const incoming =
      kind === "missing"
        ? new NextRequest(callback)
        : kind === "tampered"
          ? new NextRequest(callback, {
              headers: { Cookie: "gorth.oauth_state=invalid" },
            })
          : await request(
              kind === "foreign"
                ? callback.replace("video.example.test", "foreign.example.test")
                : callback,
              expiresAt
            )
    if (kind === "expired") {
      vi.useFakeTimers({ toFake: ["Date"] })
      vi.setSystemTime(expiresAt + 60_000)
    }
    const response = await GET(incoming)
    expect(response.status).toBe(307)
    expect(response.headers.get("Location")).toBe(
      "https://video.example.test/?auth=failed"
    )
    expect(fixture.calls).toHaveLength(0)
    expect(response.cookies.get("gorth.session_app")).toBeUndefined()
    expect(response.cookies.get("gorth.oauth_state")?.value).toBe("")
  }
)

it.each(["upstream", "invalid-handle"])(
  "does not set an app session when exchange fails (%s)",
  async (kind) => {
    fixture.unavailable = kind === "upstream"
    fixture.handle = kind === "invalid-handle" ? "invalid" : fixture.handle
    const response = await GET(await request())
    expect(response.headers.get("Location")).toBe(
      "https://video.example.test/?auth=failed"
    )
    expect(response.cookies.get("gorth.session_app")).toBeUndefined()
    expect(response.headers.get("Cache-Control")).toBe("no-store")
  }
)

it("never redirects the completed login to a foreign returnTo", async () => {
  fixture.returnTo = "https://foreign.example.test/private"
  const response = await GET(await request())
  expect(response.headers.get("Location")).toBe(
    "https://video.example.test/?auth=failed"
  )
  expect(response.cookies.get("gorth.session_app")).toBeUndefined()
})
