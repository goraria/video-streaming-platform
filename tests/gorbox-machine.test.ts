import { beforeAll, beforeEach, expect, it, vi } from "vitest"
import {
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "@gorth-com/structure/cores/jose"
vi.mock("@/utils/environment", () => ({
  appUrl: "https://gorbox-machine.example.test",
  authUrl: "https://gorbox-auth.example.test",
  isProduction: true,
}))
import {
  rawVerifyVideoBackend,
  rawVideoOrigin,
} from "@/services/gorbox-platform"
let pair: Awaited<ReturnType<typeof generateKeyPair>>,
  key: Awaited<ReturnType<typeof exportJWK>>
beforeAll(async () => {
  pair = await generateKeyPair("ES256")
  key = {
    ...(await exportJWK(pair.publicKey)),
    kid: "gorbox-test",
    alg: "ES256",
  }
})
beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url !== "https://gorbox-auth.example.test/auth/jwks")
      throw new Error("Unexpected network target")
    return Response.json({ keys: [key] })
  })
})
async function token(override: Record<string, unknown> = {}, typ = "at+jwt") {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({
    iss: "https://gorbox-auth.example.test/auth",
    aud: "https://gorbox-machine.example.test",
    sub: "confidential-video",
    azp: "confidential-video",
    client_id: "confidential-video",
    scope: "video:dispatch",
    iat: now,
    exp: now + 120,
    ...override,
  })
    .setProtectedHeader({ alg: "ES256", kid: "gorbox-test", typ })
    .sign(pair.privateKey)
}
function request(
  bearer?: string,
  extra: Record<string, string | undefined> = {}
) {
  const headers = new Headers()
  if (bearer) headers.set("Authorization", "Bearer " + bearer)
  for (const [k, v] of Object.entries(extra))
    if (v !== undefined) headers.set(k, v)
  return new Request(
    "https://gorbox-machine.example.test/catalog/event/dispatch",
    { headers }
  )
}
it("accepts an SSO-signed native client credentials token", async () => {
  await expect(
    rawVerifyVideoBackend(request(await token()))
  ).resolves.toBeUndefined()
})
it.each([
  { sub: "user", sid: "session" },
  { scope: "video:read" },
  { aud: "https://foreign.test" },
  { iss: "https://foreign.test/auth" },
  { exp: 1 },
  { iat: 9999999999, exp: 99999999999 },
  { cnf: { jkt: "dpop" } },
])("rejects user, expired or misbound credentials %j", async (override) => {
  await expect(
    rawVerifyVideoBackend(request(await token(override)))
  ).rejects.toBeTruthy()
})
it.each([
  { Cookie: "gorth.session_token=test" },
  { Origin: "https://gorbox-machine.example.test" },
  { "Sec-Fetch-Site": "same-origin" },
])("rejects browser context even with a machine grant %j", async (headers) => {
  await expect(
    rawVerifyVideoBackend(request(await token(), headers))
  ).rejects.toMatchObject({ status: 403 })
})
it("rejects missing tokens and ID tokens", async () => {
  await expect(rawVerifyVideoBackend(request())).rejects.toMatchObject({
    status: 401,
  })
  await expect(
    rawVerifyVideoBackend(request(await token({}, "JWT")))
  ).rejects.toBeTruthy()
})
it("restricts storage credentials to the endpoint audience, storage scope and 120-second token TTL", async () => {
  const now = Math.floor(Date.now() / 1000),
    claims = {
      aud: "https://gorbox-machine.example.test/internal/storage/credential",
      scope: "storage:video:credential",
      iat: now,
      exp: now + 120,
    }
  await expect(
    rawVerifyVideoBackend(request(await token(claims)), true)
  ).resolves.toBeUndefined()
  await expect(
    rawVerifyVideoBackend(
      request(await token({ ...claims, exp: now + 121 })),
      true
    )
  ).rejects.toBeTruthy()
  await expect(
    rawVerifyVideoBackend(request(await token()), true)
  ).rejects.toBeTruthy()
})
it.each([
  "http://foreign.test",
  "https://example.test/path",
  "https://user:secret@example.test",
  "https://example.test?destination=other",
  "file:///etc/passwd",
])("does not accept arbitrary platform origins %s", (raw) => {
  expect(() => rawVideoOrigin(raw)).toThrow()
})

vi.mock("@/services/platform-service", () => ({
  resolvePlatformOrigin: async (endpoint: string) => ({
    media: "https://media.example.test",
    resource: "https://resource.example.test",
    discovery: "https://discovery.example.test",
    notification: "https://notify.example.test",
    insight: "https://insight.example.test",
  } as Record<string, string>)[endpoint],
}));
