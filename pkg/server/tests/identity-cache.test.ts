import { afterEach, beforeEach, expect, it, vi } from "vitest"
import {
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "@gorth/structure/cores/jose"
import { createAuthPolicy } from "@gorth/structure/modules/auth/server"

const fixture = vi.hoisted(() => ({
  fetcher: vi.fn(),
  revoked: false,
  revocation: vi.fn(),
}))
vi.mock("@/utils/environment", () => ({
  ssoClientUrl: "https://sso.example.test",
  ssoServerUrl: "https://sso-api.example.test",
  authUrl: "https://sso.example.test",
  serverUrl: "https://video-api.example.test",
  oauthReadScope: "video:read",
  oauthWriteScope: "video:write",
  isProduction: true,
}))
vi.mock("@gorth/structure/modules/http", () => ({
  createFetcher: () => fixture.fetcher,
}))
vi.mock("@/lib/auth/runtime", () => ({
  getAuthRuntime: () => ({
    discovery: {
      metadata: async () => ({
        issuer: "https://sso.example.test/auth",
        jwks_uri: "https://sso.example.test/auth/jwks",
      }),
    },
    policy: createAuthPolicy(),
    store: {
      proof: { consume: async () => true },
      revocation: { isRevoked: fixture.revocation },
    },
  }),
}))

beforeEach(() => {
  vi.resetModules()
  fixture.fetcher.mockReset()
  fixture.fetcher.mockResolvedValue({
    status: 200,
    data: { sub: "sso-subject", status: "active", email: "user@example.test" },
  })
  fixture.revoked = false
  fixture.revocation.mockReset()
  fixture.revocation.mockImplementation(async () => fixture.revoked)
})
afterEach(() => vi.restoreAllMocks())

it("coalesces concurrent identity reads, expires at 120 seconds, and isolates tokens", async () => {
  let now = Date.now()
  vi.spyOn(Date, "now").mockImplementation(() => now)
  const { getSsoUserInfo } = await import("@/services/sso-userinfo")
  const reads = await Promise.all(
    Array.from({ length: 10 }, () => getSsoUserInfo("fixture-token"))
  )
  expect(reads.every((profile) => profile.sub === "sso-subject")).toBe(true)
  expect(fixture.fetcher).toHaveBeenCalledTimes(1)
  now += 119_999
  await getSsoUserInfo("fixture-token")
  expect(fixture.fetcher).toHaveBeenCalledTimes(1)
  now += 1
  await getSsoUserInfo("fixture-token")
  expect(fixture.fetcher).toHaveBeenCalledTimes(2)
  await getSsoUserInfo("another-token")
  expect(fixture.fetcher).toHaveBeenCalledTimes(3)
  await getSsoUserInfo("fixture-token", { fresh: true })
  expect(fixture.fetcher).toHaveBeenCalledTimes(4)
})

it.each([401, 503, "network", "malformed", "suspended"])(
  "does not reuse stale identity after a forced %s failure",
  async (failure) => {
    const { getSsoUserInfo } = await import("@/services/sso-userinfo")
    await getSsoUserInfo("fixture-token")
    if (failure === "network")
      fixture.fetcher.mockRejectedValue(new Error("offline"))
    else
      fixture.fetcher.mockResolvedValue({
        status: typeof failure === "number" ? failure : 200,
        data:
          failure === "malformed"
            ? {}
            : {
                sub: "sso-subject",
                status: failure === "suspended" ? "suspended" : "active",
              },
      })
    await expect(
      getSsoUserInfo("fixture-token", { fresh: true })
    ).rejects.toBeDefined()
    await expect(getSsoUserInfo("fixture-token")).rejects.toBeDefined()
    expect(fixture.fetcher).toHaveBeenCalledTimes(3)
  }
)

it("invalidates cached identities on grant revoke and fences an in-flight response", async () => {
  const { getSsoUserInfo, forgetSsoUserInfo } =
    await import("@/services/sso-userinfo")
  await getSsoUserInfo("fixture-token")
  await forgetSsoUserInfo("fixture-token")
  await getSsoUserInfo("fixture-token")
  expect(fixture.fetcher).toHaveBeenCalledTimes(2)
  await forgetSsoUserInfo("fixture-token")
  let release!: (value: unknown) => void
  fixture.fetcher.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        release = resolve
      })
  )
  const pending = getSsoUserInfo("fixture-token").catch(
    (error: unknown) => error
  )
  await vi.waitFor(() => expect(fixture.fetcher).toHaveBeenCalledTimes(3))
  await forgetSsoUserInfo("fixture-token")
  release({ status: 200, data: { sub: "sso-subject", status: "active" } })
  expect(await pending).toMatchObject({ code: "rejected" })
  await getSsoUserInfo("fixture-token")
  expect(fixture.fetcher).toHaveBeenCalledTimes(4)
})

it("still verifies JWT audience/scopes and persistent revocation on cached API reads", async () => {
  const issuer = "https://sso.example.test/auth"
  const audience = "https://video-api.example.test"
  const keys = await generateKeyPair("RS256")
  const jwk = {
    ...(await exportJWK(keys.publicKey)),
    kid: "cache-fixture",
    alg: "RS256",
  }
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url) =>
    String(url).includes("openid-configuration")
      ? Response.json({ issuer, jwks_uri: issuer + "/jwks" })
      : Response.json({ keys: [jwk] })
  )
  const { verifySsoAccessTokenRequest } = await import("@/services/sso")
  const token = (
    aud = audience,
    scope = "video:read video:write",
    expires = "5m"
  ) =>
    new SignJWT({ sid: "central-sid", scope })
      .setProtectedHeader({ alg: "RS256", kid: jwk.kid, typ: "at+jwt" })
      .setIssuer(issuer)
      .setAudience(aud)
      .setSubject("sso-subject")
      .setIssuedAt()
      .setExpirationTime(expires)
      .sign(keys.privateKey)
  const accessToken = await token()
  const request = (method = "GET") =>
    new Request(audience + "/user", {
      method,
      headers: { Authorization: "Bearer " + accessToken },
    })
  await verifySsoAccessTokenRequest(request(), ["video:read"])
  await verifySsoAccessTokenRequest(request(), ["video:read"])
  expect(fixture.fetcher).toHaveBeenCalledTimes(1)
  expect(fixture.revocation).toHaveBeenCalledTimes(2)
  await verifySsoAccessTokenRequest(request("POST"), ["video:write"])
  await verifySsoAccessTokenRequest(request(), ["video:read"], undefined, {
    freshProfile: true,
  })
  expect(fixture.fetcher).toHaveBeenCalledTimes(3)
  for (const invalid of [
    await token("wrong-audience"),
    await token(audience, "other:read"),
    await token(audience, "video:read", "-10s"),
  ]) {
    await expect(
      verifySsoAccessTokenRequest(
        new Request(audience + "/user", {
          headers: { Authorization: "Bearer " + invalid },
        }),
        ["video:read"]
      )
    ).rejects.toBeDefined()
  }
  expect(fixture.fetcher).toHaveBeenCalledTimes(3)
  fixture.revoked = true
  await expect(
    verifySsoAccessTokenRequest(request(), ["video:read"])
  ).rejects.toMatchObject({ code: "rejected" })
  expect(fixture.fetcher).toHaveBeenCalledTimes(3)
})
