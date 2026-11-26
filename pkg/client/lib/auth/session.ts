import "server-only"
import {
  AuthError,
  oauthCredentialsSchema,
} from "@gorth/structure/modules/auth/server"
import { z } from "@gorth/structure/cores/zod"
import { signBffRequest } from "@/lib/auth/bff-signature"
import { bffSecret, clientUrl, serverUrl } from "@/utils/environment"
import {
  resourceInteractionServerUrl,
  notificationCenterServerUrl,
  discoveryEngineServerUrl,
  mediaStorageServerUrl,
} from "@/utils/environment"
import { fetcher } from "@/utils/fetcher"
export async function sessionRequest<T>(
  payload: Record<string, unknown>
): Promise<T> {
  const target = new URL("/auth/session", serverUrl)
  const resources = [
    serverUrl,
    resourceInteractionServerUrl,
    notificationCenterServerUrl,
    discoveryEngineServerUrl,
    mediaStorageServerUrl,
  ]
    .filter(Boolean)
    .map((value) => new URL(value!).origin)
  const body = JSON.stringify({
    ...payload,
    resources: [...new Set(resources)],
  })
  const response = await fetcher<unknown>({
    url: target,
    method: "POST",
    body,
    headers: {
      ...(await signBffRequest(
        bffSecret,
        target.pathname + target.search,
        body
      )),
      "Content-Type": "application/json",
      Origin: new URL(clientUrl).origin,
    },
    timeout: 60_000,
    maxContentLength: 65536,
    maxBodyLength: 32768,
    redirect: "error",
    cache: "no-store",
    validateStatus: () => true,
  })
  if (response.status !== 200)
    throw new AuthError(response.status === 401 ? "rejected" : "unavailable")
  return response.data as T
}
export const recordSchema = z.object({
  subject: z.string(),
  expiresAt: z.number(),
  credentials: oauthCredentialsSchema,
  user: z.object({
    id: z.string(),
    externalUserId: z.string(),
    name: z.string(),
    email: z.email(),
    username: z.string().nullable(),
    image: z.string().nullable(),
  }),
})
