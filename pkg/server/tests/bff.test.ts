import { beforeEach, describe, expect, it, vi } from "vitest"
import { AuthError } from "@gorth/structure/modules/auth/server"
import { NextRequest } from "next/server"
const fixture = vi.hoisted(() => ({
  cookie: "",
  record: null as unknown,
  unavailable: false,
  calls: [] as Record<string, unknown>[],
  forwards: [] as { url: URL; headers: Headers }[],
}))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "gorth.session_app" && fixture.cookie
        ? { value: fixture.cookie }
        : name === "gorth.access_token"
          ? { value: "stale-cookie-token" }
          : undefined,
  }),
}))
vi.mock("@/utils/environment", () => ({
  nodeEnv: "production",
  clientUrl: "https://video.example.test",
  serverUrl: "https://video-api.example.test",
  sessionAppCookie: "gorth.session_app",
  accessTokenCookie: "gorth.access_token",
  refreshTokenCookie: "gorth.refresh_token",
  oauthStateCookie: "gorth.oauth_state",
  oauthCodeVerifierCookie: "gorth.oauth_verifier",
  oauthNonceCookie: "gorth.oauth_nonce",
  oauthIssuerCookie: "gorth.oauth_issuer",
  oauthReturnToCookie: "gorth.oauth_return",
  ssoClientUrl: "https://sso.example.test",
  resourceInteractionServerUrl: "https://resource.example.test",
  notificationCenterServerUrl: "https://notify.example.test",
  mediaStorageServerUrl: "https://media.example.test",
  discoveryEngineServerUrl: "https://discovery.example.test",
  ssoOAuthClientId: "video",
}))
vi.mock("@/services/route", () => ({
  forwardRouteRequest: async (input: { url: URL; headers: Headers }) => {
    fixture.forwards.push(input)
    return Response.json({ ok: true })
  },
}))
vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../client/lib/auth/session")>()
  return {
    ...actual,
    sessionRequest: async (payload: Record<string, unknown>) => {
      fixture.calls.push(payload)
      if (fixture.unavailable) throw new AuthError("unavailable")
      if (payload.operation === "logout") {
        fixture.record = null
        return { remoteRevoked: true }
      }
      return { record: fixture.record }
    },
  }
})
import { authorizeProxy, sessionHandle } from "../../client/lib/auth/dal"
import { GET, DELETE } from "../../client/app/(api)/auth/me/route"
import { GET as proxyVideo } from "../../client/app/(api)/[...path]/route"
import { GET as proxyResource } from "../../client/app/(api)/resource/[...path]/route"
import { GET as proxyMedia } from "../../client/app/(api)/media/[...path]/route"
import { GET as proxyDiscovery } from "../../client/app/(api)/discovery/[...path]/route"
import { GET as proxyNotification } from "../../client/app/(api)/notification/[...path]/route"
import { GET as proxyNotificationRoot } from "../../client/app/(api)/notification/route"

const proxyCases = [
  [
    "video",
    proxyVideo,
    "/user",
    ["user"],
    "https://video-api.example.test/user",
    401,
  ],
  [
    "resource",
    proxyResource,
    "/resource/summary",
    ["summary"],
    "https://resource.example.test/resource/summary",
    200,
  ],
  [
    "media",
    proxyMedia,
    "/media/file",
    ["file"],
    "https://media.example.test/media/file",
    200,
  ],
  [
    "discovery",
    proxyDiscovery,
    "/discovery/search",
    ["search"],
    "https://discovery.example.test/discovery/search?application=video",
    200,
  ],
  [
    "notification",
    proxyNotification,
    "/notification/inbox",
    ["inbox"],
    "https://notify.example.test/notification/inbox",
    401,
  ],
] as const

function activeRecord() {
  return {
    subject: "sso-sub",
    expiresAt: Date.now() + 600_000,
    credentials: {
      subject: "sso-sub",
      nonce: "b".repeat(43),
      accessToken: "db-access-token",
      accessExpiresAt: Date.now() + 600_000,
    },
    user: {
      id: "local-uuid",
      externalUserId: "sso-sub",
      name: "Test",
      email: "user@example.test",
      username: null,
      image: null,
    },
  }
}
beforeEach(() => {
  fixture.cookie = ""
  fixture.record = null
  fixture.unavailable = false
  fixture.calls = []
  fixture.forwards = []
})
describe("Next BFF authoritative app-session guard", () => {
  it.each(proxyCases)(
    "never reuses a leftover token cookie at the %s gateway",
    async (_name, proxy, path, segments, _target, status) => {
      const response = await proxy(
        new NextRequest("https://video.example.test" + path, {
          headers: {
            Cookie: "gorth.access_token=stale-cookie-token",
            Authorization: "Bearer injected-token",
          },
        }),
        { params: Promise.resolve({ path: [...segments] }) }
      )
      expect(response.status).toBe(status)
      for (const forward of fixture.forwards)
        expect(forward.headers.has("Authorization")).toBe(false)
      expect(fixture.calls).toHaveLength(0)
    }
  )
  it.each(proxyCases)(
    "forwards only live DB credentials with no duplicate identity read at %s",
    async (_name, proxy, path, segments, target) => {
      fixture.cookie = "a".repeat(43)
      fixture.record = activeRecord()
      const response = await proxy(
        new NextRequest("https://video.example.test" + path, {
          headers: {
            Cookie: "gorth.access_token=stale-cookie-token",
            Authorization: "Bearer injected-token",
          },
        }),
        { params: Promise.resolve({ path: [...segments] }) }
      )
      expect(response.status).toBe(200)
      expect(fixture.forwards[0]?.url.href).toBe(target)
      expect(fixture.forwards[0]?.headers.get("Authorization")).toBe(
        "Bearer db-access-token"
      )
      expect(fixture.calls).toEqual([
        { operation: "read", handle: fixture.cookie, fresh: false },
      ])
      fixture.unavailable = true
      expect(
        (
          await proxy(new NextRequest("https://video.example.test" + path), {
            params: Promise.resolve({ path: [...segments] }),
          })
        ).status
      ).toBe(503)
      expect(fixture.forwards).toHaveLength(1)
    }
  )
  it("preserves anonymous Video browsing but keeps notification root private", async () => {
    const response = await proxyVideo(
      new NextRequest("https://video.example.test/video/feed"),
      { params: Promise.resolve({ path: ["video", "feed"] }) }
    )
    expect(response.status).toBe(200)
    expect(fixture.forwards[0]?.headers.has("Authorization")).toBe(false)
    expect(
      (
        await proxyNotificationRoot(
          new NextRequest("https://video.example.test/notification")
        )
      ).status
    ).toBe(401)
    expect(fixture.forwards).toHaveLength(1)
  })
  it("never proxies using an access-token cookie without an app session", async () => {
    expect(await sessionHandle()).toBeNull()
    const result = await authorizeProxy(
      new Request("https://video.example.test/resource")
    )
    expect(result.token).toBeNull()
    expect(result.response?.status).toBe(401)
    expect(fixture.calls).toHaveLength(0)
    const legacy = await proxyVideo(
      new NextRequest("https://video.example.test/user"),
      { params: Promise.resolve({ path: ["user"] }) }
    )
    expect(legacy.status).toBe(401)
    expect(fixture.forwards).toHaveLength(0)
  })
  it("blocks deleted sessions and rejects missing or cross-site mutation origins before calling Hono", async () => {
    fixture.cookie = "a".repeat(43)
    const read = await authorizeProxy(
      new Request("https://video.example.test/resource")
    )
    expect(read.response?.status).toBe(401)
    fixture.calls = []
    for (const origin of [undefined, "https://evil.example.test"]) {
      const result = await authorizeProxy(
        new Request("https://video.example.test/resource", {
          method: "POST",
          headers: origin ? { Origin: origin } : {},
        })
      )
      expect(result.response?.status).toBe(403)
    }
    expect(fixture.calls).toHaveLength(0)
  })
  it("uses DB credentials and requests fresh SSO identity for sensitive mutations", async () => {
    fixture.cookie = "a".repeat(43)
    fixture.record = {
      subject: "sso-sub",
      createdAt: Date.now(),
      expiresAt: Date.now() + 600_000,
      verifiedAt: Date.now(),
      credentials: {
        subject: "sso-sub",
        nonce: "b".repeat(43),
        accessToken: "db-access-token",
        accessExpiresAt: Date.now() + 600_000,
        refreshToken: "server-only-refresh",
      },
      user: {
        id: "local-uuid",
        externalUserId: "sso-sub",
        name: "Test",
        email: "user@example.test",
        username: null,
        image: null,
      },
    }
    const result = await authorizeProxy(
      new Request("https://video.example.test/resource", {
        method: "POST",
        headers: { Origin: "https://video.example.test" },
      })
    )
    expect(result.token).toBe("db-access-token")
    expect(result.response).toBeNull()
    expect(fixture.calls[0]).toEqual({
      operation: "read",
      handle: fixture.cookie,
      fresh: true,
    })
    const legacy = await proxyVideo(
      new NextRequest("https://video.example.test/user?limit=5"),
      { params: Promise.resolve({ path: ["user"] }) }
    )
    expect(legacy.status).toBe(200)
    expect(fixture.forwards[0]?.url.href).toBe(
      "https://video-api.example.test/user?limit=5"
    )
    expect(fixture.forwards[0]?.headers.get("Authorization")).toBe(
      "Bearer db-access-token"
    )
    const publicResponse = await GET(
      new NextRequest("https://video.example.test/auth/me?fresh=1")
    )
    expect(publicResponse.status).toBe(200)
    expect(publicResponse.headers.get("Server-Timing")).toMatch(
      /^auth;dur=[0-9.]+$/
    )
    const payload = await publicResponse.text()
    expect(payload).toContain('"id":"sso-sub"')
    expect(payload).not.toContain("db-access-token")
    expect(payload).not.toContain("server-only-refresh")
    fixture.unavailable = true
    expect(
      (await authorizeProxy(new Request("https://video.example.test/resource")))
        .response?.status
    ).toBe(503)
    const outage = await GET(
      new NextRequest("https://video.example.test/auth/me")
    )
    expect(outage.status).toBe(503)
    expect(outage.headers.getSetCookie()).toHaveLength(0)
  })
  it("local logout blocks the next proxy call, while cross-site logout is forbidden", async () => {
    fixture.cookie = "a".repeat(43)
    const untrusted = await DELETE(
      new NextRequest("https://video.example.test/auth/me", {
        method: "DELETE",
        headers: { Origin: "https://evil.example.test" },
      })
    )
    expect(untrusted.status).toBe(403)
    expect(fixture.calls).toHaveLength(0)
    const logout = await DELETE(
      new NextRequest("https://video.example.test/auth/me", {
        method: "DELETE",
        headers: { Origin: "https://video.example.test" },
      })
    )
    expect(logout.status).toBe(200)
    expect(await logout.json()).toEqual({ user: null })
    expect(fixture.calls[0]?.operation).toBe("logout")
    expect(logout.headers.getSetCookie().join(";")).toContain("HttpOnly")
    expect(
      (await authorizeProxy(new Request("https://video.example.test/resource")))
        .response?.status
    ).toBe(401)
  })
})
