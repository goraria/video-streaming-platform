import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireChannelManager, requireVideoManager } from "@/database/access"
import { database } from "@/database"
import {
  channelsTable,
  videoAssetsTable,
  videoDailyStatsTable,
  videoImagesTable,
  videosTable,
  videoType,
} from "@/database/schema"
import { and, count, desc, eq, isNull, sql, type SQL } from "drizzle-orm"

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const maximumFeedPageSize = 24

export interface VideoFeedOptions {
  limit?: number
  offset?: number
  type?: (typeof videoType.enumValues)[number]
  channelHandle?: string
}

const thumbnailUrl = sql<string | null>`(
  SELECT ${videoImagesTable.url}
  FROM ${videoImagesTable}
  WHERE ${videoImagesTable.videoId} = ${videosTable.id}
    AND ${videoImagesTable.type} = 'thumbnail'
  ORDER BY ${videoImagesTable.isDefault} DESC, ${videoImagesTable.createdAt} ASC
  LIMIT 1
)`

const playbackId = sql<string | null>`(
  SELECT ${videoAssetsTable.playbackId}
  FROM ${videoAssetsTable}
  WHERE ${videoAssetsTable.videoId} = ${videosTable.id}
    AND ${videoAssetsTable.status} = 'ready'
    AND ${videoAssetsTable.playbackId} IS NOT NULL
    AND ${videoAssetsTable.playbackId} !~* '^ext[-_]'
  ORDER BY ${videoAssetsTable.updatedAt} DESC
  LIMIT 1
)`

const sourceUrl = sql<string | null>`(
  SELECT COALESCE(
    ${videoAssetsTable.url},
    ${videoAssetsTable.metadata}->>'sourceUrl',
    ${videoAssetsTable.metadata}->>'source_url',
    ${videoAssetsTable.metadata}->>'url',
    ${videoAssetsTable.metadata}->>'hls'
  )
  FROM ${videoAssetsTable}
  WHERE ${videoAssetsTable.videoId} = ${videosTable.id}
    AND COALESCE(
      ${videoAssetsTable.url},
      ${videoAssetsTable.metadata}->>'sourceUrl',
      ${videoAssetsTable.metadata}->>'source_url',
      ${videoAssetsTable.metadata}->>'url',
      ${videoAssetsTable.metadata}->>'hls'
    ) IS NOT NULL
  ORDER BY ${videoAssetsTable.updatedAt} DESC
  LIMIT 1
)`

const videoDuration = sql<number>`COALESCE(
  NULLIF(${videosTable.duration}, 0),
  (
    SELECT NULLIF(${videoAssetsTable.duration}, 0)
    FROM ${videoAssetsTable}
    WHERE ${videoAssetsTable.videoId} = ${videosTable.id}
    ORDER BY ${videoAssetsTable.updatedAt} DESC
    LIMIT 1
  ),
  0
)`.mapWith(Number)

const totalViews = sql<number>`(
  SELECT COALESCE(SUM(${videoDailyStatsTable.views}), 0)::int
  FROM ${videoDailyStatsTable}
  WHERE ${videoDailyStatsTable.videoId} = ${videosTable.id}
)`.mapWith(Number)

function getPublicVideoConditions(options: VideoFeedOptions = {}) {
  const conditions: SQL[] = [
    eq(videosTable.visibility, "public"),
    eq(videosTable.status, "ready"),
    isNull(videosTable.deletedAt),
    eq(channelsTable.visibility, "public"),
  ]

  if (options.type) conditions.push(eq(videosTable.type, options.type))
  if (options.channelHandle) {
    conditions.push(eq(channelsTable.handle, options.channelHandle))
  }

  return and(...conditions)
}

function getVideoFeedSelection() {
  return {
    video: {
      id: videosTable.id,
      type: videosTable.type,
      title: videosTable.title,
      duration: videoDuration,
      publishedAt: videosTable.publishedAt,
      thumbnailUrl,
      playbackId,
      views: totalViews,
    },
    channel: {
      id: channelsTable.id,
      name: channelsTable.name,
      handle: channelsTable.handle,
      avatarUrl: channelsTable.avatarUrl,
    },
  }
}

const repository = createCrudRepository(
  "video",
  {
    table: videosTable,
    keys: [crudKey("id", videosTable.id)],
    createFields: [
      "channelId",
      "type",
      "title",
      "originalTitle",
      "description",
      "slug",
      "languageCode",
      "ageRating",
      "visibility",
      "status",
      "duration",
      "isPremium",
      "isFeatured",
      "publishedAt",
      "scheduledAt",
    ],
    updateFields: [
      "type",
      "title",
      "originalTitle",
      "description",
      "slug",
      "languageCode",
      "ageRating",
      "visibility",
      "status",
      "duration",
      "isPremium",
      "isFeatured",
      "publishedAt",
      "scheduledAt",
      "deletedAt",
    ],
    dateFields: ["publishedAt", "scheduledAt", "deletedAt"],
    orderBy: videosTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (row.visibility === "public" && row.status === "ready") return
      await requireVideoManager(value(row, "id"), actor)
    },
    create: async (payload, actor) =>
      requireChannelManager(value(payload, "channelId"), actor),
    mutate: async (row, actor) => requireVideoManager(value(row, "id"), actor),
  }
)

export async function listVideos(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function listVideoFeed(options: VideoFeedOptions = {}) {
  const limit = Math.min(
    Math.max(options.limit ?? maximumFeedPageSize, 1),
    maximumFeedPageSize
  )
  const offset = Math.max(options.offset ?? 0, 0)

  const conditions = getPublicVideoConditions(options)
  const [rows, countRows] = await Promise.all([
    database
      .select(getVideoFeedSelection())
      .from(videosTable)
      .innerJoin(channelsTable, eq(channelsTable.id, videosTable.channelId))
      .where(conditions)
      .orderBy(desc(videosTable.publishedAt), desc(videosTable.createdAt))
      .limit(limit + 1)
      .offset(offset),
    database
      .select({ value: count() })
      .from(videosTable)
      .innerJoin(channelsTable, eq(channelsTable.id, videosTable.channelId))
      .where(conditions),
  ])

  const hasMore = rows.length > limit
  const data = hasMore ? rows.slice(0, limit) : rows
  const total = Number(countRows[0]?.value ?? 0)

  return {
    data,
    pagination: {
      limit,
      offset,
      total,
      pageCount: Math.ceil(total / limit),
      hasMore,
      nextOffset: hasMore ? offset + data.length : null,
    },
  }
}

export async function getPublicVideoById(id: string) {
  if (!uuidPattern.test(id)) {
    throw new Error("invalid_video_id")
  }

  const [result] = await database
    .select({
      video: {
        id: videosTable.id,
        type: videosTable.type,
        title: videosTable.title,
        originalTitle: videosTable.originalTitle,
        description: videosTable.description,
        languageCode: videosTable.languageCode,
        ageRating: videosTable.ageRating,
        duration: videoDuration,
        isPremium: videosTable.isPremium,
        publishedAt: videosTable.publishedAt,
        thumbnailUrl,
        playbackId,
        sourceUrl,
        views: totalViews,
      },
      channel: {
        id: channelsTable.id,
        name: channelsTable.name,
        handle: channelsTable.handle,
        avatarUrl: channelsTable.avatarUrl,
        description: channelsTable.description,
      },
    })
    .from(videosTable)
    .innerJoin(channelsTable, eq(channelsTable.id, videosTable.channelId))
    .where(
      and(
        getPublicVideoConditions(),
        eq(videosTable.id, id)
      )
    )
    .limit(1)

  if (!result) throw new Error("video_not_found")
  return result
}

export async function getVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createVideo(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateVideo(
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

export async function deleteVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
