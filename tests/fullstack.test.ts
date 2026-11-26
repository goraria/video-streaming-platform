import { beforeEach, expect, it, vi } from "vitest"

const fixture = vi.hoisted(() => ({
  feed: vi.fn(),
  video: vi.fn(),
  view: vi.fn(),
  database: vi.fn(),
}))
vi.mock("@/utils/environment", () => ({
  oauthCookiePrefix: "gorth",
  appUrl: "http://localhost:3031",
  authUrl: "http://localhost:3000",
  oauthClientId: "gorth-video-streaming-platform",
  oauthClientSecret: "fixture-confidential-secret",
  oauthAudience: "http://localhost:3031",
  sessionSecret: "fixture-session-secret-at-least-32-bytes",
  isProduction: false,
  rateLimitEnabled: false,
  oauthReadScope: "video:read",
  oauthWriteScope: "video:write",
  oauthNotifyAudience: "",
  oauthResourceAudience: "",
  oauthDiscoveryAudience: "",
  oauthPaymentAudience: "",
  oauthBillingAudience: "",
  oauthMediaAudience: "",
  oauthInsightAudience: "",
}))
vi.mock("@/database", () => ({ getDatabase: fixture.database }))
vi.mock("@/models/video", () => ({
  rawListVideoFeed: fixture.feed,
  rawGetPublicVideoById: fixture.video,
  rawCreateVideo: vi.fn(),
  rawGetVideo: vi.fn(),
  rawUpdateVideo: vi.fn(),
  rawDeleteVideo: vi.fn(),
  rawListVideos: vi.fn(),
}))
vi.mock("@/models/video", async (original) => ({
  ...(await original<typeof import("@/models/video")>()),
  rawListVideoCatalog: fixture.feed,
}))
vi.mock("@/models/watch-history", () => ({
  rawRecordVideoView: fixture.view,
  rawRecordWatchProgress: vi.fn(),
}))
vi.mock("@/lib/auth/server", () => ({
  authServer: { handler: () => new Response("native auth handler") },
}))

import { createApp } from "./http-app"
import { resolveActor } from "@/utils/controller"
import { requireAdmin } from "@/database/crud"
import { Hono } from "hono"

beforeEach(() => {
  vi.clearAllMocks()
  fixture.database.mockImplementation(() => {
    throw new Error("unexpected database connection")
  })
  fixture.feed.mockResolvedValue({ data: [], pagination: { total: 0 } })
})
it("starts the Hono app lazily and serves health without connecting to DB", async () => {
  const response = await createApp().request("/health")
  expect(response.status).toBe(200)
  expect(fixture.database).not.toHaveBeenCalled()
})
it("serves public video JSON under catalog, not the video UI URL", async () => {
  const app = createApp()
  const response = await app.request("/catalog/video/feed?limit=24&offset=0")
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ data: [] })
  expect(fixture.feed).toHaveBeenCalledWith({
    limit: 24,
    offset: 0,
    q: "",
  })
  expect((await app.request("/video/feed")).status).toBe(404)
})
it("rejects invalid pagination before reaching the business service", async () => {
  const response = await createApp().request(
    "/catalog/video/feed?limit=invalid"
  )
  expect(response.status).toBe(400)
  expect(fixture.feed).not.toHaveBeenCalled()
})
it("requires app session or bearer credentials on every private domain route", async () => {
  const app = createApp()
  for (const path of [
    "/catalog/user/me",
    "/catalog/studio",
    "/catalog/playlist",
    "/catalog/me/history",
  ]) {
    expect((await app.request(path)).status).toBe(401)
  }
  expect(fixture.database).not.toHaveBeenCalled()
})
it("keeps shared-service forwarding protected after local logout", async () => {
  for (const domain of [
    "resource",
    "notification",
    "discovery",
    "media",
    "payment",
    "billing",
    "insight",
  ]) {
    expect((await createApp().request("/" + domain + "/private")).status).toBe(
      401
    )
  }
})
it("mounts the official auth handler and protects user synchronization separately", async () => {
  const app = createApp()
  expect(await (await app.request("/auth/get-session")).text()).toBe(
    "native auth handler"
  )
  expect(
    (
      await app.request("/auth/sync-user", {
        method: "POST",
        headers: { Origin: "http://localhost:3031" },
      })
    ).status
  ).toBe(401)
})
it("publishes the new Video audience and scopes", async () => {
  const response = await createApp().request(
    "/.well-known/oauth-protected-resource"
  )
  expect(await response.json()).toMatchObject({
    resource: "http://localhost:3031",
    scopes_supported: ["video:read", "video:write"],
  })
})
it("does not grant admin access merely because a remote profile claims admin", () => {
  expect(() => requireAdmin({ userId: "local", isAdmin: false })).toThrow()
})
it("uses the current local Video role, never the remote role, for CRUD authorization", async () => {
  fixture.database.mockReturnValue({
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => [
            {
              id: "local-user",
              status: "active",
              role: "user",
              bannedAt: null,
              deletedAt: null,
            },
          ],
        }),
      }),
    }),
  })
  const app = new Hono()
  app.get("/", async (context: Parameters<typeof resolveActor>[0]) => {
    context.set("auth", {
      authenticated: true,
      verifiedBy: "single-sign-on",
      user: {
        id: "sso-sub",
        email: "fixture@example.test",
        name: null,
        username: null,
        image: null,
        status: "active",
      },
      app: null,
      scopes: [],
      sessionId: null,
      localRole: "admin",
    })
    return context.json(await resolveActor(context))
  })
  expect(await (await app.request("/")).json()).toEqual({
    userId: "local-user",
    isAdmin: false,
  })
})
