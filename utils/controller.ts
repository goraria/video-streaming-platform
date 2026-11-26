import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { CrudError, type CrudActor } from "@/database/crud"
import { rawGetUserByExternalId } from "@/models/user"

export function parsePagination(value: unknown, field: "limit" | "offset") {
  if (value === undefined) return undefined
  if (typeof value !== "string" || !/^\d+$/.test(value))
    throw new CrudError(
      400,
      "invalid_pagination",
      field + " must be an integer"
    )
  return Number.parseInt(value, 10)
}
export function normalizeParams(params: Record<string, string>) {
  return params
}
export async function resolveActor(
  context: Context<ApiEnv>
): Promise<CrudActor> {
  try {
    const auth = context.get("auth")
    if (!auth?.user)
      throw new CrudError(401, "unauthorized", "Authentication is required")
    const user = await rawGetUserByExternalId(auth.user.id)
    if (!user)
      throw new CrudError(409, "video_user_not_synced", "Account not synced")
    if (user.status !== "active" || user.bannedAt || user.deletedAt)
      throw new CrudError(403, "user_not_active", "Account is not active")
    return { userId: user.id, isAdmin: user.role === "admin" }
  } catch (error) {
    throw error
  }
}
