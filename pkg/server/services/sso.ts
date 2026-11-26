import {
  AuthError,
  createResourceAuth,
} from "@gorth/structure/modules/auth/server"
import { getAuthRuntime } from "@/lib/auth/runtime"
import { requestToResourceInput } from "better-auth/oauth2"

import {
  oauthReadScope,
  oauthWriteScope,
  serverUrl,
  ssoClientUrl,
  isProduction,
} from "@/utils/environment"
import { normalizeUrl } from "@/utils/formatter"
import { getSsoUserInfo } from "@/services/sso-userinfo"
export { getSsoUserInfo } from "@/services/sso-userinfo"

export function getOAuthProtectedResourceMetadata() {
  return {
    resource: getExpectedAudience(),
    authorization_servers: [getExpectedIssuer()],
    scopes_supported: [oauthReadScope, oauthWriteScope],
    bearer_methods_supported: ["header"],
  }
}

export interface SsoAccessTokenClaims {
  iss?: string
  sub: string
  sid?: string
  aud?: string | string[]
  exp?: number
  nbf?: number
  scope?: string
  email?: string
  name?: string | null
  preferred_username?: string | null
  status?: "active" | "inactive" | "suspended" | "deleted"
  picture?: string | null
  user_metadata?: Record<string, unknown>
  gorth_app?: Record<string, unknown>
  [key: string]: unknown
}

function getExpectedIssuer() {
  if (!ssoClientUrl) throw new AuthError("invalid_configuration")
  return normalizeUrl(new URL("/auth", ssoClientUrl).toString())
}

function getExpectedAudience() {
  if (!serverUrl) throw new Error("missing_server_url")
  return new URL(serverUrl).origin
}

async function getOpenIdConfiguration() {
  return await getAuthRuntime().discovery.metadata()
}

const verifiedProfiles = new WeakMap<globalThis.Request, SsoAccessTokenClaims>()
export async function verifySsoAccessTokenRequest(
  request: globalThis.Request,
  requiredScopes: string[],
  accessToken?: string,
  options: { freshProfile?: boolean } = {}
) {
  const input = requestToResourceInput(request)
  if (!input.authorizationHeader && accessToken)
    input.authorizationHeader = `Bearer ${accessToken}`
  const metadata = await getOpenIdConfiguration()
  const runtime = getAuthRuntime()
  const sensitive =
    Boolean(options.freshProfile) ||
    !["GET", "HEAD", "OPTIONS"].includes(request.method)
  async function verifyProfile(subject: string, fresh: boolean) {
    const authorization = input.authorizationHeader ?? ""
    const token = authorization.replace(/^(Bearer|DPoP) /, "")
    const profile = await getSsoUserInfo(token, { fresh })
    if (profile.sub !== subject) throw new AuthError("rejected")
    if (profile.status && profile.status !== "active")
      throw new AuthError("forbidden")
    verifiedProfiles.set(request, profile)
  }
  const resource = createResourceAuth({
    verification: {
      jwksUrl: metadata.jwks_uri,
      verifyOptions: {
        issuer: metadata.issuer,
        audience: getExpectedAudience(),
      },
      requiredScopes,
    },
    proof: runtime.store.proof,
    revocation: runtime.store.revocation,
    policy: runtime.policy,
    onlineVerification: "sensitive",
    allowLoopbackHttp: !isProduction,
    async verifyActive(claims) {
      await verifyProfile(claims.sub!, true)
    },
  })
  const claims = await resource.verify(input, { sensitive })
  // Bound missed-event/status freshness even on routine reads. This cache is
  // checked only AFTER token verification and the durable revocation lookup.
  if (!sensitive) await verifyProfile(claims.sub!, false)
  return claims as SsoAccessTokenClaims
}
export async function getVerifiedSsoUserInfo(
  request: globalThis.Request,
  accessToken: string
) {
  return verifiedProfiles.get(request) ?? getSsoUserInfo(accessToken)
}
export const verifyBackchannelLogoutToken = (token: string) =>
  getAuthRuntime().logout.verify(token)
