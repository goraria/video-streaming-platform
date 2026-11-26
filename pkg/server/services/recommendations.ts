import { database } from "@/database"
import {
  channelsTable,
  videoAssetsTable,
  videoDailyStatsTable,
  videoImagesTable,
  videosTable,
  videoTagsTable,
} from "@/database/schema"
import { and, desc, eq, isNull, ne, sql } from "drizzle-orm"

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const recommendationBatchSize = 8
const maximumRecommendations = 24

export interface RecommendationOptions {
  videoId: string
  limit?: number
  offset?: number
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
  ORDER BY ${videoAssetsTable.updatedAt} DESC
  LIMIT 1
)`

const duration = sql<number>`COALESCE(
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

const views = sql<number>`(
  SELECT COALESCE(SUM(${videoDailyStatsTable.views}), 0)::int
  FROM ${videoDailyStatsTable}
  WHERE ${videoDailyStatsTable.videoId} = ${videosTable.id}
)`.mapWith(Number)

export async function listVideoRecommendations({
  videoId,
  limit: requestedLimit,
  offset: requestedOffset,
}: RecommendationOptions) {
  if (!uuidPattern.test(videoId)) throw new Error("invalid_video_id")

  const [source] = await database
    .select({
      id: videosTable.id,
      title: videosTable.title,
      type: videosTable.type,
      channelId: videosTable.channelId,
    })
    .from(videosTable)
    .where(
      and(
        eq(videosTable.id, videoId),
        eq(videosTable.visibility, "public"),
        eq(videosTable.status, "ready"),
        isNull(videosTable.deletedAt)
      )
    )
    .limit(1)

  if (!source) throw new Error("video_not_found")

  const limit = Math.min(
    Math.max(requestedLimit ?? recommendationBatchSize, 1),
    recommendationBatchSize
  )
  const offset = Math.min(
    Math.max(requestedOffset ?? 0, 0),
    maximumRecommendations
  )
  const available = Math.max(maximumRecommendations - offset, 0)
  const fetchLimit = Math.min(limit, available)

  if (fetchLimit === 0) {
    return {
      data: [],
      pagination: { limit, offset, hasMore: false, nextOffset: null },
    }
  }

  const commonTagCount = sql<number>`(
    SELECT COUNT(*)::int
    FROM ${videoTagsTable} candidate_tags
    WHERE candidate_tags.video_id = ${videosTable.id}
      AND candidate_tags.tag_id IN (
        SELECT source_tags.tag_id
        FROM ${videoTagsTable} source_tags
        WHERE source_tags.video_id = ${source.id}
      )
  )`.mapWith(Number)

  const commonTitleWordCount = sql<number>`(
    SELECT COUNT(*)::int
    FROM (
      SELECT DISTINCT word
      FROM regexp_split_to_table(
        LOWER(${source.title}),
        '[[:space:][:punct:]]+'
      ) AS word
      WHERE LENGTH(word) >= 2
    ) source_words
    WHERE LOWER(${videosTable.title}) LIKE '%' || source_words.word || '%'
  )`.mapWith(Number)

  const relevance = sql<number>`(
    CASE WHEN ${videosTable.channelId} = ${source.channelId} THEN 100 ELSE 0 END
    + (${commonTagCount}) * 50
    + (${commonTitleWordCount}) * 25
    + CASE WHEN ${videosTable.type} = ${source.type} THEN 10 ELSE 0 END
  )`.mapWith(Number)

  const rows = await database
    .select({
      video: {
        id: videosTable.id,
        type: videosTable.type,
        title: videosTable.title,
        duration,
        publishedAt: videosTable.publishedAt,
        thumbnailUrl,
        playbackId,
        views,
      },
      channel: {
        id: channelsTable.id,
        name: channelsTable.name,
        handle: channelsTable.handle,
        avatarUrl: channelsTable.avatarUrl,
      },
      relevance,
    })
    .from(videosTable)
    .innerJoin(channelsTable, eq(channelsTable.id, videosTable.channelId))
    .where(
      and(
        ne(videosTable.id, source.id),
        eq(videosTable.visibility, "public"),
        eq(videosTable.status, "ready"),
        isNull(videosTable.deletedAt),
        eq(channelsTable.visibility, "public")
      )
    )
    .orderBy(
      desc(relevance),
      desc(videosTable.publishedAt),
      desc(videosTable.createdAt)
    )
    .limit(fetchLimit + 1)
    .offset(offset)

  const hasMore =
    rows.length > fetchLimit && offset + fetchLimit < maximumRecommendations
  const data = rows.slice(0, fetchLimit).map(({ video, channel }) => ({
    video,
    channel,
  }))

  return {
    data,
    pagination: {
      limit,
      offset,
      hasMore,
      nextOffset: hasMore ? offset + data.length : null,
    },
  }
}
