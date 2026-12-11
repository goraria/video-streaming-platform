import { beforeEach, expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock("@gorth-com/structure/utils/requester", () => ({ requester: f.fetch }))
vi.mock("@/utils/environment", () => ({
  appUrl: "https://video-grant.example.test",
  authUrl: "https://auth-grant.example.test",
  isProduction: true,
  oauthClientId: "existing-confidential-video",
  oauthClientSecret: "fixture-server-only-secret",
}))
beforeEach(() => {
  vi.resetModules()
  f.fetch
    .mockReset()
    .mockResolvedValue({
      status: 200,
      data: {
        access_token: "fixture-machine-grant",
        token_type: "Bearer",
        expires_in: 120,
      },
    })
})
it("uses Better Auth client credentials and coalesces concurrent token requests", async () => {
  const { rawVideoBackendToken: videoBackendToken } = await import("@/services/gorbox-platform")
  expect(
    await Promise.all(
      Array.from({ length: 10 }, () => videoBackendToken("media"))
    )
  ).toEqual(Array(10).fill("fixture-machine-grant"))
  expect(f.fetch).toHaveBeenCalledTimes(1)
  const request = f.fetch.mock.calls[0]![0],
    body = new URLSearchParams(String(request.body))
  expect(String(request.url)).toBe(
    "https://auth-grant.example.test/auth/oauth2/token"
  )
  expect(body.get("resource")).toBe("https://media-grant.example.test")
  expect(body.get("scope")).toBe("video:media:delegate")
  expect(body.has("client_id")).toBe(false)
  expect(body.has("client_secret")).toBe(false)
  expect(new Headers(request.headers).get("authorization")).toBe(
    "Basic " + Buffer.from("existing-confidential-video:fixture-server-only-secret").toString("base64")
  )
  expect(body.get("grant_type")).toBe("client_credentials")
})
it.each([
  { token_type: "JWT" },
  { expires_in: 0 },
  { expires_in: 601 },
  { access_token: "" },
])("rejects malformed or overly long grants %j", async (invalid) => {
  f.fetch.mockResolvedValue({
    status: 200,
    data: {
      access_token: "fixture",
      token_type: "Bearer",
      expires_in: 120,
      ...invalid,
    },
  })
  const { rawVideoBackendToken: videoBackendToken } = await import("@/services/gorbox-platform")
  await expect(videoBackendToken("media")).rejects.toMatchObject({
    status: 503,
  })
})

vi.mock("@/services/platform-service", () => ({
  resolvePlatformOrigin: async (endpoint: string) => ({
    media: "https://media-grant.example.test",
    resource: "https://resource-grant.example.test",
    notification: "https://notify-grant.example.test",
    discovery: "https://discovery-grant.example.test",
    insight: "https://insight-grant.example.test",
  } as Record<string, string>)[endpoint],
}));
