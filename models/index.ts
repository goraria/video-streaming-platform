import "server-only"
import { and, eq, isNull, or, sql, getColumns, type Table } from "drizzle-orm"
import type { PgColumn } from "drizzle-orm/pg-core"
import { channelsTable as channels, channelMembersTable as members, userTable as users, videoDeliveryOutboxTable as outbox } from "@/database/schema"
import { getDatabase, type Database } from "@/database"
import { CrudError } from "@/database/crud"
import { formatVideoValue } from "@/utils/video-formatter"
import { videoAccessInput } from "@/schemas/gorbox"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { rawRequireVideoById } from "@/models/video"

export async function rawVideoAccess(actor: VideoActor | null, raw: unknown) {
  const p = videoAccessInput.parse(raw)
  if (p.resourceType === "channel") {
    const [row] = await getDatabase().select({id: channels.id, owner_subject: users.externalUserId})
      .from(channels).innerJoin(users, eq(users.id, channels.ownerUserId))
      .where(and(eq(channels.id, p.resourceId), eq(channels.visibility, "public"), eq(users.status, "active"), isNull(users.deletedAt)))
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

export function rawVideoSelection(table: Table) {
  return Object.fromEntries(Object.values(getColumns(table)).map(column => [column.name, column])) as Record<string, PgColumn>
}
export async function rawVideoRows<T = Record<string, unknown>>(
  query: PromiseLike<unknown[]>,
): Promise<T[]> {
  return formatVideoValue(await query) as T[]
}

export async function rawCheckVideoChannel(
  actor: VideoActor,
  id: string,
  level: "edit" | "admin" = "edit",
  tx: Pick<Database, "select"> = getDatabase()
) {
  const [c] = await rawVideoRows<{
    id: string
    owner_user_id: string
    role: string
  }>(
      tx.select({id: channels.id, owner_user_id: channels.ownerUserId, role: members.role})
        .from(channels).leftJoin(members, and(eq(members.channelId, channels.id), eq(members.userId, actor.id)))
        .where(eq(channels.id, id)).for("update", {of: channels})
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
  tx: Pick<Database, "select"> = getDatabase()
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
    tx.select({id: channels.id}).from(channels)
      .leftJoin(members, and(eq(members.channelId, channels.id), eq(members.userId, actor.id)))
      .where(and(eq(channels.id, v.channel_id), or(eq(channels.ownerUserId, actor.id), sql`${members.userId} is not null`, sql`${actor.isAdmin}`)))
  )
  if (!allowed) rawVideoError(404, "video_not_found")
  return v
}

export async function rawEnqueueVideoEvent(
  tx: Pick<Database, "insert">,
  videoId: string,
  kind: string,
  version: number
) {
  await tx.insert(outbox).values({id: crypto.randomUUID(), videoId, kind, version})
    .onConflictDoNothing({target: [outbox.videoId, outbox.kind, outbox.version]})
}
