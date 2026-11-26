import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
  value,
} from "@/database/crud"
import { requireChannelViewer } from "@/database/access"
import { getDatabase } from "@/database"
import {
  channelsTable,
  videoDailyStatsTable,
  videosTable,
} from "@/database/schema"
import { and, eq, isNull, sql } from "drizzle-orm"

const repository = createCrudRepository(
  "channel",
  {
    table: channelsTable,
    keys: [crudKey("id", channelsTable.id)],
    createFields: [
      "ownerUserId",
      "handle",
      "name",
      "description",
      "avatarUrl",
      "bannerUrl",
      "visibility",
    ],
    updateFields: [
      "handle",
      "name",
      "description",
      "avatarUrl",
      "bannerUrl",
      "visibility",
    ],
    orderBy: channelsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => requireChannelViewer(value(row, "id"), actor),
    create: (payload, actor) =>
      requireOwnedField(payload, "ownerUserId", actor),
    mutate: (row, actor) => requireOwnedField(row, "ownerUserId", actor),
  }
)

export async function rawListChannels(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetPublicChannelByHandle(handle: string) {
  const publicVideoCounts = getDatabase()
    .select({
      channelId: videosTable.channelId,
      value: sql<number>`COUNT(*)::int`.mapWith(Number).as("video_count"),
    })
    .from(videosTable)
    .where(
      and(
        eq(videosTable.visibility, "public"),
        eq(videosTable.status, "ready"),
        isNull(videosTable.deletedAt)
      )
    )
    .groupBy(videosTable.channelId)
    .as("public_video_counts")

  const channelViewCounts = getDatabase()
    .select({
      channelId: videosTable.channelId,
      value: sql<number>`COALESCE(SUM(${videoDailyStatsTable.views}), 0)::int`
        .mapWith(Number)
        .as("view_count"),
    })
    .from(videoDailyStatsTable)
    .innerJoin(videosTable, eq(videosTable.id, videoDailyStatsTable.videoId))
    .groupBy(videosTable.channelId)
    .as("channel_view_counts")

  const [channel] = await getDatabase()
    .select({
      id: channelsTable.id,
      handle: channelsTable.handle,
      name: channelsTable.name,
      description: channelsTable.description,
      avatarUrl: channelsTable.avatarUrl,
      bannerUrl: channelsTable.bannerUrl,
      createdAt: channelsTable.createdAt,
      videos: sql<number>`COALESCE(${publicVideoCounts.value}, 0)`.mapWith(
        Number
      ),
      views: sql<number>`COALESCE(${channelViewCounts.value}, 0)`.mapWith(
        Number
      ),
    })
    .from(channelsTable)
    .leftJoin(
      publicVideoCounts,
      eq(publicVideoCounts.channelId, channelsTable.id)
    )
    .leftJoin(
      channelViewCounts,
      eq(channelViewCounts.channelId, channelsTable.id)
    )
    .where(
      and(
        eq(channelsTable.handle, handle),
        eq(channelsTable.visibility, "public")
      )
    )
    .limit(1)

  if (!channel) throw new Error("channel_not_found")
  return channel
}

export async function rawGetMyChannel(ownerUserId: string) {
  const [channel] = await getDatabase()
    .select({
      id: channelsTable.id,
      handle: channelsTable.handle,
      name: channelsTable.name,
      description: channelsTable.description,
      avatarUrl: channelsTable.avatarUrl,
      bannerUrl: channelsTable.bannerUrl,
      visibility: channelsTable.visibility,
    })
    .from(channelsTable)
    .where(eq(channelsTable.ownerUserId, ownerUserId))
    .limit(1)

  if (!channel) throw new Error("channel_not_found")
  return channel
}

export async function rawGetChannel(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateChannel(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateChannel(
  actor: CrudActor,
  params: Record<string, string | undefined>,
  input: unknown
) {
  try {
    return await repository.update(actor, params, input)
  } catch (error) {
    throw error
  }
}

export async function rawDeleteChannel(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
