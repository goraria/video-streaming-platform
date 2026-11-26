import "server-only"
import {
  clientCredentialsTokenRequest,
  requestToResourceInput,
  verifyAccessTokenRequest,
  isInsufficientScopeError,
} from "better-auth/oauth2"
import * as env from "@/utils/environment"
import { fetcher } from "@/utils/fetcher"
import { rawVideoError } from "@/models/index"
const registry = {
  media: env.oauthMediaAudience,
  resource: env.oauthResourceAudience,
  notification: env.oauthNotifyAudience,
  discovery: env.oauthDiscoveryAudience,
  insight: env.oauthInsightAudience,
  insightPolicy: env.oauthInsightAudience,
}
const grants = new Map<string, { token: string; until: number }>()
const audienceVariables = {
  media: "NEXT_OAUTH_MEDIA_AUDIENCE",
  resource: "NEXT_OAUTH_RESOURCE_AUDIENCE",
  notification: "NEXT_OAUTH_NOTIFY_AUDIENCE",
  discovery: "NEXT_OAUTH_DISCOVERY_AUDIENCE",
  insight: "NEXT_OAUTH_INSIGHT_AUDIENCE",
  insightPolicy: "NEXT_OAUTH_INSIGHT_AUDIENCE",
  video: "NEXT_OAUTH_AUDIENCE",
} as const

export function rawAssertVideoPlatformConfiguration(
  domain: keyof typeof audienceVariables
) {
  const resource = domain === "video" ? env.oauthAudience : registry[domain]
  const missingVariables = Object.entries({
    [audienceVariables[domain]]: resource,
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
  rawVideoOrigin(resource)
  rawVideoOrigin(env.authUrl)
}
const pendingGrants = new Map<string, Promise<string>>()
export async function rawVideoBackendToken(
  domain: keyof typeof registry | "video"
) {
  const cached = grants.get(domain)
  if (cached && cached.until > Date.now() + 30000) return cached.token
  const pending = pendingGrants.get(domain)
  if (pending) return pending
  const issued = issueVideoBackendToken(domain)
  pendingGrants.set(domain, issued)
  try {
    return await issued
  } finally {
    pendingGrants.delete(domain)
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
async function issueVideoBackendToken(domain: keyof typeof registry | "video") {
  rawAssertVideoPlatformConfiguration(domain)
  const cached = grants.get(domain)
  if (cached && cached.until > Date.now() + 30000) return cached.token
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
    resource: rawVideoOrigin(
      domain === "video" ? env.oauthAudience : registry[domain]
    ),
  })
  const response = await fetcher<{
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
    validateStatus: () => true,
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
  grants.set(domain, {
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
  rawAssertVideoPlatformConfiguration(domain)
  const response = await fetcher<T>({
    url: new URL(path, rawVideoOrigin(registry[domain])),
    method: "POST",
    body,
    headers: {
      Authorization: `Bearer ${await rawVideoBackendToken(domain)}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    timeout: 15000,
    validateStatus: () => true,
  })
  if (response.status === 401) grants.delete(domain)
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
          : rawVideoOrigin(env.oauthAudience),
        typ: "at+jwt",
        algorithms: ["RS256", "ES256", "EdDSA"],
        requiredClaims: ["iss", "aud", "sub", "client_id", "iat", "exp"],
        maxTokenAge: maxAge,
      },
    })
    if (
      typeof claims.client_id !== "string" ||
      claims.sub !== claims.client_id ||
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
