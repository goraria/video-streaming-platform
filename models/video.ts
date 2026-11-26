import "server-only"
import { sql, and, desc, eq, isNull, ne, count, type SQL } from "drizzle-orm"
import { getDatabase, type Database } from "@/database"
import { rawGetStoredHls } from "@/models/video-asset"
import { rawVideoRows, rawVideoError, rawCheckVideoAccess, rawCheckVideoChannel, rawEnqueueVideoEvent, type VideoActor, type VideoRecord } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { channelInput, videoInput, videoEditInput, publishInput, attachInput, pageInput, captionInput, mediaDeliveryResult } from "@/schemas/gorbox"
import { z } from "@gorth-com/structure/cores/zod"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { channelsTable, videoAssetsTable, videoDailyStatsTable, videoImagesTable, videosTable, videoTagsTable, videoType } from "@/database/schema"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireChannelManager, requireVideoManager } from "@/database/access"

export async function rawGetMyVideoChannel(actor: VideoActor) {
  const [c] = await rawVideoRows(
    sql`SELECT id,handle,name,description,avatar_url AS "avatarUrl",banner_url AS "bannerUrl",visibility FROM channel WHERE owner_user_id=${actor.id}::uuid ORDER BY created_at,id LIMIT 1`
  )
  if (!c) rawVideoError(404, "channel_not_found")
  return { data: c }
}

export async function rawManageVideoChannel(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = z
    .object({
      userId: z.uuid(),
      role: z.enum(["admin", "editor", "viewer"]).nullable(),
    })
    .strict()
    .parse(raw)
  return getDatabase().transaction(async (tx) => {
    const c = await rawCheckVideoChannel(actor, id, "admin", tx)
    if (p.userId === c.owner_user_id)
      rawVideoError(403, "owner_role_immutable")
    if (p.role === null)
      await tx.execute(
        sql`DELETE FROM channel_member WHERE channel_id=${id}::uuid AND user_id=${p.userId}::uuid`
      )
    else
      await tx.execute(
        sql`INSERT INTO channel_member(channel_id,user_id,role) VALUES (${id}::uuid,${p.userId}::uuid,${p.role}) ON CONFLICT(channel_id,user_id) DO UPDATE SET role=EXCLUDED.role`
      )
    return { saved: true }
  })
}

export async function rawGetVideoChannel(handle: string) {
  const [c] = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    sql`SELECT c.id,c.handle,c.name,c.description,c.avatar_url AS "avatarUrl",c.banner_url AS "bannerUrl",c.created_at AS "createdAt",u.external_user_id AS owner_subject,0 AS subscribers,(SELECT count(*)::int FROM video v WHERE v.channel_id=c.id AND v.status='ready' AND v.visibility='public' AND v.deleted_at IS NULL AND (v.media_asset_id IS NOT NULL OR EXISTS(SELECT 1 FROM video_asset hls WHERE hls.video_id=v.id AND hls.status='ready' AND hls.metadata->>'source'='external-hls')) AND v.published_at<=now()) AS videos,(SELECT coalesce(sum(view_count),0)::bigint FROM video v WHERE v.channel_id=c.id AND v.deleted_at IS NULL AND v.visibility='public' AND v.status='ready') AS views FROM channel c JOIN "user" u ON u.id=c.owner_user_id WHERE c.handle=${handle} AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL`
  )
  if (!c || !(await rawFilterVideoPolicy([c])).length)
    rawVideoError(404, "channel_not_found")
  const stats = await rawVideoPlatform<{ subscribers: number }>(
    "resource",
    "/resource/video/channel-stats",
    { channelId: c.id }
  )
  const channel: Record<string, unknown> = { ...c }
  delete channel.owner_subject
  return {
    data: {
      ...channel,
      views: Number(c.views),
      subscribers: stats.subscribers,
    },
  }
}

export function rawVideoDto(v: Record<string, unknown>) {
  return {
    video: {
      id: v.id,
      type: v.type,
      title: v.title,
      description: v.description,
      duration: Number(v.duration),
      publishedAt: v.published_at,
      thumbnailUrl: v.media_asset_id
        ? `/catalog/video/${v.id}/thumbnail`
        : null,
      views: Number(v.view_count ?? 0),
      languageCode: v.language_code,
      ageRating: v.age_rating,
      isPremium: false,
    },
    channel: {
      id: v.channel_id,
      name: v.channel_name,
      handle: v.handle,
      avatarUrl: v.avatar_url,
    },
  }
}

export async function rawListVideoCatalog(raw: unknown) {
  const p = pageInput.parse(raw)
  const condition = sql`v.deleted_at IS NULL AND v.visibility='public' AND v.status='ready' AND (v.media_asset_id IS NOT NULL OR EXISTS(SELECT 1 FROM video_asset hls WHERE hls.video_id=v.id AND hls.status='ready' AND hls.metadata->>'source'='external-hls')) AND v.published_at<=now() AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM episode e JOIN season se ON se.id=e.season_id JOIN series s ON s.id=e.series_id WHERE e.video_id=v.id AND (s.deleted_at IS NOT NULL OR se.deleted_at IS NOT NULL OR s.visibility NOT IN('public','unlisted') OR se.visibility NOT IN('public','unlisted')))
 AND (${p.type ?? null}::text IS NULL OR v.type::text=${p.type ?? null}) AND (${p.language ?? null}::text IS NULL OR v.language_code=${p.language ?? null})
 AND (${p.channel ?? null}::text IS NULL OR c.handle=${p.channel ?? null}) AND (${p.q}='' OR strpos(lower(v.title||' '||coalesce(v.description,'')),lower(${p.q}))>0)`
  const candidates = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    sql`SELECT v.*,c.name AS channel_name,c.handle,c.avatar_url,u.external_user_id AS owner_subject,count(*) OVER() AS total FROM video v JOIN channel c ON c.id=v.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE ${condition} AND (${p.family ?? "false"}='false' OR v.age_rating='all') AND (${p.category ?? null}::text IS NULL OR EXISTS(SELECT 1 FROM video_category vc JOIN category cat ON cat.id=vc.category_id WHERE vc.video_id=v.id AND cat.slug=${p.category ?? null} AND cat.is_active)) ORDER BY v.published_at DESC,v.id DESC LIMIT ${p.limit} OFFSET ${p.offset}`
  )
  const data = await rawFilterVideoPolicy(candidates)
  const total = Number(candidates[0]?.total ?? 0)
  return {
    data: data.map(rawVideoDto),
    pagination: {
      limit: p.limit,
      offset: p.offset,
      total,
      pageCount: Math.ceil(total / p.limit),
      hasMore: candidates.length === p.limit,
      nextOffset: candidates.length === p.limit ? p.offset + p.limit : null,
    },
  }
}

export async function rawGetVideoDetail(
  id: string,
  actor: VideoActor | null
) {
  const v = await rawCheckVideoAccess(id, actor)
  return {
    data: {
      ...rawVideoDto(v),
      captions: await rawVideoRows(
        sql`SELECT id,language_code AS language,label FROM video_caption WHERE video_id=${id}::uuid AND status='ready' AND vtt IS NOT NULL`
      ),
      version: v.version,
    },
  }
}

export async function rawGetVideoDelivery(
  id: string,
  actor: VideoActor | null,
  kind = "transcode"
) {
  const v = await rawCheckVideoAccess(id, actor)
  if (v.status === "ready" && !v.media_asset_id && kind === "transcode")
    return rawGetStoredHls(id)
  if (v.status !== "ready" || !v.media_asset_id || !v.media_owner_subject)
    rawVideoError(409, "video_not_ready")
  const delivery = await rawVideoPlatform<{
    url: string
    expiresIn: number
    contentType: string
  }>("media", "/media/video/delivery", {
    videoId: id,
    assetId: v.media_asset_id,
    ownerExternalUserId: v.media_owner_subject,
    kind,
  })
  const parsed = mediaDeliveryResult.safeParse(delivery)
  if (
    !parsed.success ||
    parsed.data.contentType !==
      (kind === "thumbnail" ? "image/webp" : "video/mp4")
  )
    rawVideoError(503, "invalid_media_delivery")
  return parsed.data
}

export async function rawCreateVideoChannel(
  actor: VideoActor,
  raw: unknown
) {
  const p = channelInput.parse(raw)
  const [row] = await rawVideoRows(
    sql`INSERT INTO channel(owner_user_id,handle,name,description) VALUES (${actor.id}::uuid,${p.handle},${p.name},${p.description}) RETURNING *`
  )
  return { data: row }
}

export async function rawListVideoStudio(actor: VideoActor) {
  return {
    data: await rawVideoRows(
      sql`SELECT v.*,c.name AS channel_name,c.handle FROM video v JOIN channel c ON c.id=v.channel_id LEFT JOIN channel_member m ON m.channel_id=c.id AND m.user_id=${actor.id}::uuid WHERE v.deleted_at IS NULL AND (c.owner_user_id=${actor.id}::uuid OR m.role IN ('owner','admin','editor')) ORDER BY v.updated_at DESC LIMIT 100`
    ),
    channels: await rawVideoRows(
      sql`SELECT c.* FROM channel c LEFT JOIN channel_member m ON m.channel_id=c.id AND m.user_id=${actor.id}::uuid WHERE c.owner_user_id=${actor.id}::uuid OR m.role IN ('owner','admin','editor') ORDER BY c.created_at DESC`
    ),
  }
}

export async function rawCreateStudioVideo(
  actor: VideoActor,
  raw: unknown
) {
  const p = videoInput.parse(raw)
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoChannel(actor, p.channelId, "edit", tx)
    const id = crypto.randomUUID()
    const [v] = await rawVideoRows(
      sql`INSERT INTO video(id,channel_id,title,description,type,slug,language_code,age_rating) VALUES (${id}::uuid,${p.channelId}::uuid,${p.title},${p.description},${p.type},${id},${p.languageCode},${p.ageRating}) RETURNING *`,
      tx
    )
    return { data: v }
  })
}

export async function rawEditStudioVideo(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = videoEditInput.parse(raw)
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [v] = await rawVideoRows(
      sql`UPDATE video SET title=coalesce(${p.title ?? null},title),description=coalesce(${p.description ?? null},description),type=coalesce(${p.type ?? null}::video_type,type),language_code=coalesce(${p.languageCode ?? null},language_code),age_rating=coalesce(${p.ageRating ?? null},age_rating),version=version+1,updated_at=now() WHERE id=${id}::uuid AND version=${p.version} RETURNING *`,
      tx
    )
    if (!v) rawVideoError(409, "version_conflict")
    await rawEnqueueVideoEvent(tx, id, "index", Number(v.version))
    return { data: v }
  })
}

export async function rawAttachStudioVideo(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = attachInput.parse(raw)
  const current = await rawCheckVideoAccess(id, actor, true)
  if (current.version !== p.version) rawVideoError(409, "version_conflict")
  const media = await rawVideoPlatform<{
    status: string
    resourceId: string
  }>("media", "/media/video/prepare", {
    videoId: id,
    assetId: p.assetId,
    ownerExternalUserId: actor.subject,
  })
  if (media.resourceId !== id) rawVideoError(403, "asset_resource_mismatch")
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [v] = await rawVideoRows(
      sql`UPDATE video SET media_asset_id=${p.assetId}::uuid,media_owner_subject=${actor.subject},status='processing',visibility='draft',version=version+1,updated_at=now() WHERE id=${id}::uuid AND version=${p.version} RETURNING *`,
      tx
    )
    if (!v) rawVideoError(409, "version_conflict")
    return { data: v }
  })
}

export async function rawRefreshStudioVideo(actor: VideoActor, id: string) {
  const v = await rawCheckVideoAccess(id, actor, true)
  if (!v.media_asset_id) rawVideoError(409, "upload_required")
  const state = await rawVideoPlatform<{
    status: string
    duration: number
    resourceId: string
  }>("media", "/media/video/inspect", {
    videoId: id,
    assetId: v.media_asset_id,
    ownerExternalUserId: v.media_owner_subject,
  })
  if (
    state.resourceId !== id ||
    !["processing", "ready", "failed"].includes(state.status)
  )
    rawVideoError(409, "invalid_media_state")
  if (
    state.status === "ready" &&
    (!Number.isFinite(state.duration) ||
      state.duration <= 0 ||
      state.duration > 7200)
  )
    rawVideoError(409, "invalid_measured_duration")
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [updated] = await rawVideoRows(
      sql`UPDATE video SET status=${state.status === "ready" ? "ready" : state.status === "failed" ? "failed" : "processing"}::video_status,duration=${Math.ceil(state.duration || 0)},version=version+1,updated_at=now() WHERE id=${id}::uuid AND version=${v.version} RETURNING *`,
      tx
    )
    if (!updated) rawVideoError(409, "version_conflict")
    return { data: updated }
  })
}

export async function rawRetryStudioVideo(actor: VideoActor, id: string) {
  const v = await rawCheckVideoAccess(id, actor, true)
  if (!v.media_asset_id || !v.media_owner_subject)
    rawVideoError(409, "upload_required")
  await rawVideoPlatform("media", "/media/video/prepare", {
    videoId: id,
    assetId: v.media_asset_id,
    ownerExternalUserId: v.media_owner_subject,
  })
  return rawRefreshStudioVideo(actor, id)
}

export async function rawPublishStudioVideo(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = publishInput.parse(raw)
  const v = await rawCheckVideoAccess(id, actor, true)
  if (v.version !== p.version) rawVideoError(409, "version_conflict")
  if (p.visibility !== "draft") {
    if (v.status !== "ready") rawVideoError(409, "processing_required")
    await rawGetVideoDelivery(id, actor)
    if (v.type === "episode") {
      const [episode] = await rawVideoRows(
        sql`SELECT e.id FROM episode e JOIN season se ON se.id=e.season_id JOIN series s ON s.id=e.series_id WHERE e.video_id=${id}::uuid AND s.deleted_at IS NULL AND se.deleted_at IS NULL AND s.visibility IN('public','unlisted') AND se.visibility IN('public','unlisted')`
      )
      if (!episode) rawVideoError(409, "published_series_episode_required")
    }
  }
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [updated] = await rawVideoRows<VideoRecord>(
      sql`UPDATE video SET visibility=${p.visibility}::video_visibility,published_at=CASE WHEN ${p.visibility} IN ('public','unlisted','private') THEN coalesce(published_at,now()) ELSE NULL END,scheduled_at=${p.scheduledAt ?? null}::timestamp,version=version+1,updated_at=now() WHERE id=${id}::uuid AND version=${p.version} RETURNING *`,
      tx
    )
    if (!updated) rawVideoError(409, "version_conflict")
    await rawEnqueueVideoEvent(tx, id, "publish", updated.version)
    return { data: updated }
  })
}

export async function rawDeleteStudioVideo(actor: VideoActor, id: string) {
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [v] = await rawVideoRows(
      sql`UPDATE video SET deleted_at=now(),visibility='private',version=version+1 WHERE id=${id}::uuid RETURNING version`,
      tx
    )
    await rawEnqueueVideoEvent(tx, id, "delete", Number(v.version))
    return { deleted: true }
  })
}

export async function rawSaveVideoCaption(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = captionInput.parse(raw)
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    await tx.execute(
      sql`INSERT INTO video_caption(video_id,language_code,label,url,status,vtt) VALUES (${id}::uuid,${p.language},${p.label},${"/internal/catalog/video/" + id + "/caption/" + p.language},'ready',${p.vtt}) ON CONFLICT(video_id,language_code) DO UPDATE SET label=EXCLUDED.label,vtt=EXCLUDED.vtt,status='ready',updated_at=now()`
    )
    return { saved: true }
  })
}

export async function rawGetVideoCaption(
  id: string,
  language: string,
  actor: VideoActor | null
) {
  await rawCheckVideoAccess(id, actor)
  const [c] = await rawVideoRows(
    sql`SELECT vtt FROM video_caption WHERE video_id=${id}::uuid AND language_code=${language} AND status='ready'`
  )
  if (!c?.vtt) rawVideoError(404, "caption_not_found")
  return String(c.vtt)
}

export async function rawReconcileVideoProcessing() {
  const [v] = await rawVideoRows(
    sql`SELECT id,version,media_asset_id,media_owner_subject FROM video WHERE status='processing' AND media_asset_id IS NOT NULL AND deleted_at IS NULL AND updated_at<now()-interval '5 seconds' ORDER BY updated_at,id LIMIT 1`
  )
  if (!v) return { checked: 0 }
  try {
    const state = await rawVideoPlatform<{
      status: string
      duration: number
      resourceId: string
    }>("media", "/media/video/inspect", {
      videoId: v.id,
      assetId: v.media_asset_id,
      ownerExternalUserId: v.media_owner_subject,
    })
    if (
      state.resourceId !== v.id ||
      !["processing", "ready", "failed"].includes(state.status) ||
      (state.status === "ready" &&
        (!Number.isFinite(state.duration) ||
          state.duration <= 0 ||
          state.duration > 7200))
    )
      throw new Error("invalid_processing_response")
    await getDatabase().transaction(async (tx) => {
      const [updated] = await rawVideoRows(
        sql`UPDATE video SET status=${state.status}::video_status,duration=${state.status === "ready" ? Math.ceil(state.duration) : 0},updated_at=now(),version=version+${state.status === "processing" ? 0 : 1} WHERE id=${v.id}::uuid AND version=${v.version} AND status='processing' AND deleted_at IS NULL RETURNING version`,
        tx
      )
      if (updated && state.status !== "processing")
        await rawEnqueueVideoEvent(
          tx,
          String(v.id),
          "processed",
          Number(updated.version)
        )
    })
    return { checked: 1, status: state.status }
  } catch {
    await getDatabase().execute(
      sql`UPDATE video SET updated_at=now() WHERE id=${v.id}::uuid AND version=${v.version} AND status='processing'`
    )
    return { checked: 1, retry: true }
  }
}

const recommendationUuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const recommendationBatchSize = 8

const maximumRecommendations = 24

export interface RecommendationOptions {
  videoId: string
  limit?: number
  offset?: number
}

const recommendationThumbnailUrl = sql<string | null>`(
  SELECT ${videoImagesTable.url}
  FROM ${videoImagesTable}
  WHERE ${videoImagesTable.videoId} = ${videosTable.id}
    AND ${videoImagesTable.type} = 'thumbnail'
  ORDER BY ${videoImagesTable.isDefault} DESC, ${videoImagesTable.createdAt} ASC
  LIMIT 1
)`

const recommendationPlaybackId = sql<string | null>`(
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

export async function rawListVideoRecommendations({
  videoId,
  limit: requestedLimit,
  offset: requestedOffset,
}: RecommendationOptions) {
  if (!recommendationUuidPattern.test(videoId)) throw new Error("invalid_video_id")

  const [source] = await getDatabase()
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

  const rows = await getDatabase()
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

const playbackId = sql<string | null>`NULL`

const sourceUrl = sql<string | null>`NULL`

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

export async function rawListVideos(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawRequireVideoById(
  id: string,
  tx: Pick<Database, "execute"> = getDatabase()
) {
  const [v] = await rawVideoRows<VideoRecord>(
    sql`SELECT v.*,c.name AS channel_name,c.handle,c.avatar_url,c.visibility AS channel_visibility,u.external_user_id AS owner_subject,u.status AS owner_status,u.deleted_at AS owner_deleted_at,
    NOT EXISTS(SELECT 1 FROM episode e JOIN season se ON se.id=e.season_id JOIN series s ON s.id=e.series_id WHERE e.video_id=v.id AND (s.deleted_at IS NOT NULL OR se.deleted_at IS NOT NULL OR s.visibility NOT IN('public','unlisted') OR se.visibility NOT IN('public','unlisted'))) AS parent_visible
    FROM video v JOIN channel c ON c.id=v.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE v.id=${id}::uuid AND v.deleted_at IS NULL`,
    tx
  )
  if (!v) rawVideoError(404, "video_not_found")
  return v
}

export async function rawListVideoFeed(options: VideoFeedOptions = {}) {
  const limit = Math.min(
    Math.max(options.limit ?? maximumFeedPageSize, 1),
    maximumFeedPageSize
  )
  const offset = Math.max(options.offset ?? 0, 0)

  const conditions = getPublicVideoConditions(options)
  const [rows, countRows] = await Promise.all([
    getDatabase()
      .select(getVideoFeedSelection())
      .from(videosTable)
      .innerJoin(channelsTable, eq(channelsTable.id, videosTable.channelId))
      .where(conditions)
      .orderBy(desc(videosTable.publishedAt), desc(videosTable.createdAt))
      .limit(limit + 1)
      .offset(offset),
    getDatabase()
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

export async function rawGetPublicVideoById(id: string) {
  if (!uuidPattern.test(id)) {
    throw new Error("invalid_video_id")
  }

  const [result] = await getDatabase()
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
    .where(and(getPublicVideoConditions(), eq(videosTable.id, id)))
    .limit(1)

  if (!result) throw new Error("video_not_found")
  return result
}

export async function rawGetVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideo(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideo(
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

export async function rawDeleteVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
