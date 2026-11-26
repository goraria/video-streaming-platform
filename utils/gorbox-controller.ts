import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { rawGetUserByExternalId } from "@/models/user"
import { rawVideoError, type VideoActor } from "@/models/index"
export async function videoActor(
  c: Context<ApiEnv>,
  optional = false
): Promise<VideoActor | null> {
  const auth = c.get("auth")
  if (!auth) {
    if (optional) return null
    rawVideoError(401, "unauthorized")
  }
  const u = await rawGetUserByExternalId(auth.user.id)
  if (!u || u.status !== "active" || u.bannedAt || u.deletedAt)
    rawVideoError(403, "account_restricted")
  return { id: u.id, subject: u.externalUserId, isAdmin: u.role === "admin" }
}
