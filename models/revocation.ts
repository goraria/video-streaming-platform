import "server-only"
import { QueryBuilder } from "drizzle-orm/pg-core"
import { and, eq, gt, gte, inArray, isNull, lte, or } from "drizzle-orm"
import { createRemoteJWKSet } from "@gorth-com/structure/cores/jose"
import {
  AuthError,
  createLogoutVerifier,
  type VerifiedLogout,
} from "@gorth-com/structure/modules/auth/server"
import { getAuthConfig } from "@/lib/auth/config"
import { getDatabase } from "@/database"
import { revocationTable, sessionTable, userTable } from "@/database/auth"

let verifier: ReturnType<typeof createLogoutVerifier> | undefined
export async function rawVerifyBackchannelLogoutToken(token: string) {
  if (!verifier) {
    const config = getAuthConfig()
    const key = createRemoteJWKSet(new URL("/auth/jwks", config.ssoOrigin))
    verifier = createLogoutVerifier({
      issuer: config.issuer,
      clientId: config.clientId,
      requireSid: false,
      getVerificationKey: async () => key,
      storage: {
        apply: rawEndSsoSessions,
        isRevoked: rawIsSsoSessionRevoked,
      },
    })
  }
  return verifier.verify(token)
}
// Thin RP event adapter: protocol sessions remain owned by Better Auth.
export async function rawEndSsoSessions(logout: VerifiedLogout) {
  if (!logout.sid && !logout.subject) throw new AuthError("rejected")
  const subject = logout.subject
    ? inArray(sessionTable.userId, new QueryBuilder().select({id:userTable.id}).from(userTable).where(eq(userTable.externalUserId,logout.subject)))
    : undefined
  const filter = logout.sid
    ? and(eq(sessionTable.ssoSessionId, logout.sid), subject)
    : and(
        subject,
        lte(sessionTable.createdAt, new Date(logout.issuedAt + 1000))
      )
  if (!filter) throw new AuthError("rejected")
  return getDatabase().transaction(async (transaction) => {
    const receipt = await transaction
      .insert(revocationTable)
      .values({
        jti: logout.jti,
        sid: logout.sid ?? null,
        subject: logout.subject ?? null,
        expiresAt: new Date(logout.revokeUntil),
        createdAt: new Date(logout.issuedAt),
      })
      .onConflictDoNothing()
      .returning({ id: revocationTable.jti })
    if (!receipt.length) return false
    await transaction.delete(sessionTable).where(filter)
    return true
  })
}
export async function rawIsSsoSessionRevoked(input: {
  subject: string
  sid?: string
  issuedAt: number
  now: number
}) {
  const [receipt] = await getDatabase()
    .select({ id: revocationTable.jti })
    .from(revocationTable)
    .where(
      and(
        gt(revocationTable.expiresAt, new Date(input.now)),
        or(
          input.sid
            ? and(
                eq(revocationTable.sid, input.sid),
                or(
                  isNull(revocationTable.subject),
                  eq(revocationTable.subject, input.subject)
                )
              )
            : undefined,
          and(
            isNull(revocationTable.sid),
            eq(revocationTable.subject, input.subject),
            // receipt + 1s >= session creation, with a typed timestamp encoder.
            gte(revocationTable.createdAt, new Date(input.issuedAt - 1000))
          )
        )
      )
    )
    .limit(1)
  return Boolean(receipt)
}
