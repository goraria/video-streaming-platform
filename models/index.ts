import "server-only"
import { sql, type SQL } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { CrudError } from "@/database/crud"
import { formatVideoValue } from "@/utils/video-formatter"
import { videoAccessInput } from "@/schemas/gorbox"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { rawRequireVideoById } from "@/models/video"

export async function rawVideoAccess(actor: VideoActor | null, raw: unknown) {
  const p = videoAccessInput.parse(raw)
  if (p.resourceType === "channel") {
    const [row] = await rawVideoRows<{ id: unknown; owner_subject: unknown }>(
      sql`SELECT c.id,u.external_user_id AS owner_subject FROM channel c JOIN "user" u ON u.id=c.owner_user_id WHERE c.id=${p.resourceId}::uuid AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL`
    )
    if (!row || !(await rawFilterVideoPolicy([row])).length)
      rawVideoError(404, "channel_not_found")
  } else await rawCheckVideoAccess(p.resourceId, actor)
  return { allowed: true }
}

export interface VideoActor {
  id: string
  subject: string
  isAdmin: boolean
}

export type VideoTx = Parameters<Parameters<Database["transaction"]>[0]>[0]

export function rawVideoError(status: number, code: string): never {
  throw new CrudError(status, code, code)
}

export function rawIsHiddenVideoError(error: unknown) {
  return error instanceof CrudError && [403, 404].includes(error.status)
}

export async function rawVideoRows<T = Record<string, unknown>>(
  query: SQL,
  tx: Pick<Database, "execute"> = getDatabase()
): Promise<T[]> {
  return formatVideoValue(Array.from(await tx.execute(query))) as T[]
}

export async function rawCheckVideoChannel(
  actor: VideoActor,
  id: string,
  level: "edit" | "admin" = "edit",
  tx: Pick<Database, "execute"> = getDatabase()
) {
  const [c] = await rawVideoRows<{
    id: string
    owner_user_id: string
    role: string
  }>(
    sql`SELECT c.id,c.owner_user_id,m.role FROM channel c LEFT JOIN channel_member m ON m.channel_id=c.id AND m.user_id=${actor.id}::uuid WHERE c.id=${id}::uuid FOR UPDATE OF c`,
    tx
  )
  if (!c) rawVideoError(404, "channel_not_found")
  if (
    c.owner_user_id !== actor.id &&
    !actor.isAdmin &&
    !(
      level === "admin" ? ["owner", "admin"] : ["owner", "admin", "editor"]
    ).includes(c.role)
  )
    rawVideoError(403, "channel_permission_denied")
  return c
}

export interface VideoRecord extends Record<string, unknown> {
  id: string
  channel_id: string
  owner_subject: string
  visibility: string
  status: string
  deleted_at: unknown
  published_at: string | null
  scheduled_at: string | null
  duration: number
  version: number
  media_asset_id: string | null
  media_owner_subject: string | null
  title: string
  description: string
  language_code: string
  type: string
  channel_name: string
  handle: string
}

export function rawPubliclyPlayable(
  v: Pick<
    VideoRecord,
    "visibility" | "status" | "deleted_at" | "published_at"
  > & {
    channel_visibility?: unknown
    parent_visible?: unknown
    owner_status?: unknown
    owner_deleted_at?: unknown
  },
  now = Date.now()
) {
  return (
    !v.deleted_at &&
    v.status === "ready" &&
    v.channel_visibility !== "private" &&
    v.parent_visible !== false &&
    (v.owner_status === undefined || v.owner_status === "active") &&
    !v.owner_deleted_at &&
    ["public", "unlisted"].includes(v.visibility) &&
    !!v.published_at &&
    new Date(v.published_at).getTime() <= now
  )
}

export async function rawCheckVideoAccess(
  id: string,
  actor: VideoActor | null,
  edit = false,
  tx: Pick<Database, "execute"> = getDatabase()
) {
  const v = await rawRequireVideoById(id, tx)
  if (!edit && rawPubliclyPlayable(v)) {
    if (!(await rawFilterVideoPolicy([v])).length)
      rawVideoError(404, "video_not_found")
    return v
  }
  if (!actor) rawVideoError(404, "video_not_found")
  if (edit) {
    await rawCheckVideoChannel(actor, v.channel_id, "edit", tx)
    return v
  }
  const [allowed] = await rawVideoRows(
    sql`SELECT c.id FROM channel c LEFT JOIN channel_member m ON m.channel_id=c.id AND m.user_id=${actor.id}::uuid WHERE c.id=${v.channel_id}::uuid AND (c.owner_user_id=${actor.id}::uuid OR m.user_id IS NOT NULL OR ${actor.isAdmin})`,
    tx
  )
  if (!allowed) rawVideoError(404, "video_not_found")
  return v
}

export async function rawEnqueueVideoEvent(
  tx: Pick<Database, "execute">,
  videoId: string,
  kind: string,
  version: number
) {
  await tx.execute(
    sql`INSERT INTO video_delivery_outbox(id,video_id,kind,version) VALUES (${crypto.randomUUID()}::uuid,${videoId}::uuid,${kind},${version}) ON CONFLICT(video_id,kind,version) DO NOTHING`
  )
}
