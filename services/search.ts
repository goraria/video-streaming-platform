import { getDatabase } from "@/database"
import {
  categoriesTable,
  channelsTable,
  episodesTable,
  moviesTable,
  seriesCategoriesTable,
  seriesTable,
  tagsTable,
  videoCategoriesTable,
  videoImagesTable,
  videosTable,
  videoTagsTable,
  videoType,
} from "@/database/schema"
import {
  and,
  count,
  desc,
  eq,
  ilike,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

export const searchResultType = [...videoType.enumValues, "series"] as const

export type SearchResultType = (typeof searchResultType)[number]

export interface SearchOptions {
  query: string
  type?: SearchResultType
  limit?: number
  offset?: number
}

const maximumSearchPageSize = 24

const thumbnailUrl = sql<string | null>`(
  SELECT ${videoImagesTable.url}
  FROM ${videoImagesTable}
  WHERE ${videoImagesTable.videoId} = ${videosTable.id}
    AND ${videoImagesTable.type} = 'thumbnail'
  ORDER BY ${videoImagesTable.isDefault} DESC, ${videoImagesTable.createdAt} ASC
  LIMIT 1
)`

function videoSearchCondition(pattern: string) {
  return or(
    ilike(videosTable.title, pattern),
    ilike(videosTable.originalTitle, pattern),
    ilike(videosTable.description, pattern),
    ilike(channelsTable.name, pattern),
    ilike(channelsTable.handle, pattern),
    ilike(channelsTable.description, pattern),
    sql<boolean>`EXISTS (
      SELECT 1
      FROM ${videoTagsTable}
      INNER JOIN ${tagsTable} ON ${tagsTable.id} = ${videoTagsTable.tagId}
      WHERE ${videoTagsTable.videoId} = ${videosTable.id}
        AND (${tagsTable.name} ILIKE ${pattern} OR ${tagsTable.slug} ILIKE ${pattern})
    )`,
    sql<boolean>`EXISTS (
      SELECT 1
      FROM ${videoCategoriesTable}
      INNER JOIN ${categoriesTable} ON ${categoriesTable.id} = ${videoCategoriesTable.categoryId}
      WHERE ${videoCategoriesTable.videoId} = ${videosTable.id}
        AND (
          ${categoriesTable.name} ILIKE ${pattern}
          OR ${categoriesTable.slug} ILIKE ${pattern}
          OR ${categoriesTable.description} ILIKE ${pattern}
        )
    )`,
    sql<boolean>`EXISTS (
      SELECT 1
      FROM ${moviesTable}
      WHERE ${moviesTable.videoId} = ${videosTable.id}
        AND ${moviesTable.tagline} ILIKE ${pattern}
    )`,
    sql<boolean>`EXISTS (
      SELECT 1
      FROM ${episodesTable}
      INNER JOIN ${seriesTable} ON ${seriesTable.id} = ${episodesTable.seriesId}
      WHERE ${episodesTable.videoId} = ${videosTable.id}
        AND (
          ${seriesTable.title} ILIKE ${pattern}
          OR ${seriesTable.originalTitle} ILIKE ${pattern}
          OR ${seriesTable.description} ILIKE ${pattern}
        )
    )`
  )
}

function seriesSearchCondition(pattern: string) {
  return or(
    ilike(seriesTable.title, pattern),
    ilike(seriesTable.originalTitle, pattern),
    ilike(seriesTable.description, pattern),
    ilike(channelsTable.name, pattern),
    ilike(channelsTable.handle, pattern),
    ilike(channelsTable.description, pattern),
    sql<boolean>`EXISTS (
      SELECT 1
      FROM ${seriesCategoriesTable}
      INNER JOIN ${categoriesTable} ON ${categoriesTable.id} = ${seriesCategoriesTable.categoryId}
      WHERE ${seriesCategoriesTable.seriesId} = ${seriesTable.id}
        AND (
          ${categoriesTable.name} ILIKE ${pattern}
          OR ${categoriesTable.slug} ILIKE ${pattern}
          OR ${categoriesTable.description} ILIKE ${pattern}
        )
    )`
  )
}

export async function rawSearchCatalog(options: SearchOptions) {
  const query = options.query.trim().slice(0, 120)
  const limit = Math.min(
    Math.max(options.limit ?? maximumSearchPageSize, 1),
    maximumSearchPageSize
  )
  const offset = Math.max(options.offset ?? 0, 0)

  if (!query) {
    return {
      data: [],
      pagination: { limit, offset, total: 0, hasMore: false, nextOffset: null },
    }
  }

  const pattern = `%${query}%`
  const includeVideos = options.type !== "series"
  const includeSeries = !options.type || options.type === "series"
  const fetchSize = offset + limit + 1

  const videoConditions: SQL[] = [
    eq(videosTable.visibility, "public"),
    eq(videosTable.status, "ready"),
    isNull(videosTable.deletedAt),
    eq(channelsTable.visibility, "public"),
    videoSearchCondition(pattern)!,
  ]

  if (options.type && options.type !== "series") {
    videoConditions.push(eq(videosTable.type, options.type))
  }

  const seriesConditions: SQL[] = [
    eq(seriesTable.visibility, "public"),
    isNull(seriesTable.deletedAt),
    eq(channelsTable.visibility, "public"),
    seriesSearchCondition(pattern)!,
  ]

  const [videoRows, seriesRows, videoCountRows, seriesCountRows] =
    await Promise.all([
      includeVideos
        ? getDatabase()
            .select({
              id: videosTable.id,
              type: videosTable.type,
              title: videosTable.title,
              description: videosTable.description,
              thumbnailUrl,
              duration: videosTable.duration,
              publishedAt: videosTable.publishedAt,
              channel: {
                id: channelsTable.id,
                name: channelsTable.name,
                handle: channelsTable.handle,
                avatarUrl: channelsTable.avatarUrl,
              },
            })
            .from(videosTable)
            .innerJoin(
              channelsTable,
              eq(channelsTable.id, videosTable.channelId)
            )
            .where(and(...videoConditions))
            .orderBy(desc(videosTable.publishedAt), desc(videosTable.createdAt))
            .limit(fetchSize)
        : Promise.resolve([]),
      includeSeries
        ? getDatabase()
            .select({
              id: seriesTable.id,
              type: sql<SearchResultType>`'series'`,
              title: seriesTable.title,
              description: seriesTable.description,
              thumbnailUrl: seriesTable.posterUrl,
              duration: sql<number>`0`,
              publishedAt: seriesTable.publishedAt,
              channel: {
                id: channelsTable.id,
                name: channelsTable.name,
                handle: channelsTable.handle,
                avatarUrl: channelsTable.avatarUrl,
              },
            })
            .from(seriesTable)
            .innerJoin(
              channelsTable,
              eq(channelsTable.id, seriesTable.channelId)
            )
            .where(and(...seriesConditions))
            .orderBy(desc(seriesTable.publishedAt), desc(seriesTable.createdAt))
            .limit(fetchSize)
        : Promise.resolve([]),
      includeVideos
        ? getDatabase()
            .select({ value: count() })
            .from(videosTable)
            .innerJoin(
              channelsTable,
              eq(channelsTable.id, videosTable.channelId)
            )
            .where(and(...videoConditions))
        : Promise.resolve([{ value: 0 }]),
      includeSeries
        ? getDatabase()
            .select({ value: count() })
            .from(seriesTable)
            .innerJoin(
              channelsTable,
              eq(channelsTable.id, seriesTable.channelId)
            )
            .where(and(...seriesConditions))
        : Promise.resolve([{ value: 0 }]),
    ])

  const rows = [...videoRows, ...seriesRows].sort((left, right) => {
    const leftTime = left.publishedAt?.getTime() ?? 0
    const rightTime = right.publishedAt?.getTime() ?? 0
    return rightTime - leftTime
  })
  const data = rows.slice(offset, offset + limit)
  const total =
    Number(videoCountRows[0]?.value ?? 0) +
    Number(seriesCountRows[0]?.value ?? 0)
  const hasMore = offset + data.length < total

  return {
    data,
    pagination: {
      limit,
      offset,
      total,
      hasMore,
      nextOffset: hasMore ? offset + data.length : null,
    },
  }
}
