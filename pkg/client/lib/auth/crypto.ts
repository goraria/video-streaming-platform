import "server-only"
import { createHash } from "node:crypto"
import {
  createAuthCipher,
  AuthError,
} from "@gorth/structure/modules/auth/server"
import { authSecret, ssoOAuthClientId } from "@/utils/environment"
function cipher() {
  if (!authSecret || Buffer.byteLength(authSecret) < 32)
    throw new AuthError("invalid_configuration")
  return createAuthCipher({
    key: createHash("sha256")
      .update("gorth-video-bff:" + authSecret)
      .digest(),
    audience: ssoOAuthClientId,
  })
}
export const sealTransaction = (
  transaction: Record<string, unknown>,
  expiresAt: number
) => cipher().seal(transaction, "transaction", expiresAt)
export const openTransaction = (value: string) =>
  cipher().open(value, "transaction")
