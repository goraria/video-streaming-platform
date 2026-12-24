import "server-only"
import { resolvePlatformOrigin } from "@/services/platform-service"
import {
  clientCredentialsTokenRequest,
  requestToResourceInput,
  verifyAccessTokenRequest,
  isInsufficientScopeError,
} from "better-auth/oauth2"
import * as env from "@/utils/environment"
import { requester } from "@gorth-com/structure/utils/requester"
import { rawVideoError } from "@/models/index"
const registry = {
  media: "media",
  resource: "resource",
  notification: "notification",
  discovery: "discovery",
  insight: "insight",
  insightPolicy: "insight",
} as const
const grants = new Map<string, { token: string; until: number }>()
export async function rawAssertVideoPlatformConfiguration(
  domain: keyof typeof registry | "video",
  serviceOrigin?: string,
) {
  const resource = domain === "video" ? env.appUrl : serviceOrigin ?? await resolvePlatformOrigin(registry[domain])
  const missingVariables = Object.entries({
    [domain === "video" ? "NEXT_PUBLIC_APP_URL" : `platform_service:${registry[domain]}`]: resource,
    NEXT_PUBLIC_AUTH_URL: env.authUrl,
    NEXT_OAUTH_CLIENT_ID: env.oauthClientId,
    NEXT_OAUTH_CLIENT_SECRET: env.oauthClientSecret,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name)
  const invalidVariables: string[] = []
  if (missingVariables.length || invalidVariables.length) {
    // Names only: never log credentials, tokens, URLs or SDK/provider error causes.
    console.error("[video/platform/config]", {
      domain,
      missingVariables,
      invalidVariables,
    })
    rawVideoError(
      503,
      domain === "insightPolicy"
        ? "insight_policy_not_configured"
        : "backend_oauth_not_configured"
    )
  }
  rawVideoOrigin(env.authUrl)
  return rawVideoOrigin(resource ?? "")
}
const pendingGrants = new Map<string, Promise<string>>()
export async function rawVideoBackendToken(
  domain: keyof typeof registry | "video",
  serviceOrigin?: string,
) {
  const resource = await rawAssertVideoPlatformConfiguration(domain, serviceOrigin)
  const key = domain + ":" + resource
  const cached = grants.get(key)
  if (cached && cached.until > Date.now() + 30000) return cached.token
  const pending = pendingGrants.get(key)
  if (pending) return pending
  const issued = issueVideoBackendToken(domain, resource, key)
  pendingGrants.set(key, issued)
  try {
    return await issued
  } finally {
    pendingGrants.delete(key)
  }
}
export function rawVideoOrigin(raw: string) {
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    rawVideoError(503, "platform_not_configured")
  }
  if (
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash ||
    (u.protocol !== "https:" &&
      (env.isProduction ||
        u.protocol !== "http:" ||
        !["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)))
  )
    rawVideoError(503, "invalid_platform_origin")
  return u.origin
}
async function issueVideoBackendToken(domain: keyof typeof registry | "video", resource: string, key: string) {
  if (!env.oauthClientId || !env.oauthClientSecret)
    rawVideoError(503, "backend_oauth_not_configured")
  const endpoint = new URL("/auth/oauth2/token", rawVideoOrigin(env.authUrl)).href
  const input = await clientCredentialsTokenRequest({
    options: {
      clientId: env.oauthClientId,
      clientSecret: env.oauthClientSecret,
    },
    tokenEndpoint: endpoint,
    tokenEndpointAuth: {
      method: "client_secret_basic",
    },
    scope:
      domain === "video"
        ? "video:dispatch"
        : domain === "insightPolicy"
          ? "video:insight:policy"
          : `video:${domain}:${domain === "media" ? "delegate" : domain === "resource" ? "read" : domain === "discovery" ? "write" : "publish"}`,
    resource,
  })
  const response = await requester<{
    access_token: string
    expires_in: number
    token_type: string
    error?: string
  }>({
    url: endpoint,
    method: "POST",
    headers: input.headers,
    body: input.body,
    cache: "no-store",
    redirect: "error",
    timeout: 10000,
    acceptStatus: () => true,
  })
  const grant = response.data
  if (response.status < 200 || response.status >= 300) {
    const code = grant?.error
    console.error("[video/platform/grant]", JSON.stringify({
      domain,
      status: response.status,
      code: code && ["invalid_client", "invalid_scope", "invalid_target", "unauthorized_client", "unsupported_grant_type", "invalid_request"].includes(code)
        ? code
        : undefined,
    }))
    rawVideoError(503, "backend_grant_unavailable")
  }
  if (
    !grant?.access_token ||
    grant.token_type !== "Bearer" ||
    !Number.isInteger(grant.expires_in) ||
    grant.expires_in < 1 ||
    grant.expires_in > 600
  )
    rawVideoError(503, "backend_grant_unavailable")
  grants.set(key, {
    token: grant.access_token,
    until: Date.now() + Math.min(grant.expires_in, 600) * 1000,
  })
  return grant.access_token
}
export async function rawVideoPlatform<T>(
  domain: keyof typeof registry,
  path: string,
  body: unknown
): Promise<T> {
  if (
    !path.startsWith(`/${domain === "insightPolicy" ? "insight" : domain}/`) ||
    path.includes("?") ||
    path.includes("#") ||
    path.includes("..")
  )
    rawVideoError(400, "invalid_platform_path")
  const origin = await rawAssertVideoPlatformConfiguration(domain)
  const response = await requester<T>({
    url: new URL(path, origin),
    method: "POST",
    body,
    headers: {
      Authorization: `Bearer ${await rawVideoBackendToken(domain, origin)}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    timeout: 15000,
    acceptStatus: () => true,
  })
  if (response.status === 401) grants.delete(domain + ":" + origin)
  if (domain === "insightPolicy" && [401, 403].includes(response.status))
    rawVideoError(503, "insight_policy_access_unavailable")
  if (response.status < 200 || response.status >= 300)
    rawVideoError(
      response.status >= 500 ? 503 : response.status,
      "platform_request_failed"
    )
  return response.data
}
export async function rawVerifyVideoBackend(request: Request, storage = false) {
  if (
    ["origin", "cookie", "sec-fetch-site"].some((h) => request.headers.has(h))
  )
    rawVideoError(403, "machine_request_required")
  const input = requestToResourceInput(request)
  if (!/^Bearer \S+$/i.test(input.authorizationHeader ?? ""))
    rawVideoError(401, "missing_machine_grant")
  input.authorizationHeader = "Bearer " + input.authorizationHeader!.slice(7)
  const scope = storage ? "storage:video:credential" : "video:dispatch",
    maxAge = storage ? 120 : 600
  try {
    const claims = await verifyAccessTokenRequest(input, {
      jwksUrl: new URL("/auth/jwks", rawVideoOrigin(env.authUrl)).href,
      requiredScopes: [scope],
      verifyOptions: {
        issuer: new URL("/auth", rawVideoOrigin(env.authUrl)).href,
        audience: storage
          ? new URL("/internal/storage/credential", rawVideoOrigin(env.appUrl))
              .href
          : rawVideoOrigin(env.appUrl),
        typ: "at+jwt",
        algorithms: ["RS256", "ES256", "EdDSA"],
        requiredClaims: ["iss", "aud", "sub", "client_id", "iat", "exp", "azp"],
        maxTokenAge: maxAge,
      },
    })
    if (
      typeof claims.azp !== "string" ||
      !claims.azp.trim() ||
      claims.sub !== claims.azp ||
      claims.sid !== undefined ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      claims.exp <= claims.iat ||
      claims.exp - claims.iat > maxAge ||
      (claims.status !== undefined && claims.status !== "active")
    )
      rawVideoError(403, "forbidden_machine_grant")
  } catch (error) {
    if (error && typeof error === "object" && "status" in error) throw error
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : ""
    const status = isInsufficientScopeError(error)
      ? 403
      : /^(ERR_JWT|ERR_JWS|ERR_JOSE|ERR_JWKS_NO_MATCHING_KEY)/.test(code)
        ? 401
        : 503
    rawVideoError(status, "machine_verification_failed")
  }
}
