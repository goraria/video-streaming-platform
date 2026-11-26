import "server-only"
import {
  createBffSigner,
  createBffVerifier,
  type ProofStorage,
} from "@gorth/structure/modules/auth/server"

// Keep the deployed Video protocol namespace and UTF-8 key representation.
const context = "gorth-video-bff-v1"
export function signBffRequest(
  secret: string,
  path: string,
  body: string,
  now = Date.now()
) {
  return createBffSigner({
    context,
    key: () => new TextEncoder().encode(secret),
    now: () => now,
    maxBodyBytes: 32768,
  })(path, body)
}
export function verifyBffRequest(
  secret: string,
  request: Request,
  body: string,
  proof: ProofStorage,
  now = Date.now()
) {
  return createBffVerifier({
    context,
    key: () => new TextEncoder().encode(secret),
    proof,
    now: () => now,
    maxBodyBytes: 32768,
  })(request, body)
}
