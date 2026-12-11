import "server-only"
import { sql, and, asc, desc, eq, isNull, isNotNull, ne, count, exists, notExists, or, inArray, lte, lt, type SQL, type SQLWrapper } from "drizzle-orm"
import { alias, QueryBuilder } from "drizzle-orm/pg-core"
import { getDatabase, type Database } from "@/database"
import { rawGetStoredHls } from "@/models/video-asset"
import { rawVideoRows, rawVideoSelection, rawVideoError, rawCheckVideoAccess, rawCheckVideoChannel, rawEnqueueVideoEvent, type VideoActor, type VideoRecord } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { channelInput, videoInput, videoEditInput, publishInput, attachInput, pageInput, captionInput, mediaDeliveryResult } from "@/schemas/gorbox"
import { z } from "@gorth-com/structure/cores/zod"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { channelsTable, channelMembersTable, userTable, videoAssetsTable, videoDailyStatsTable, videoImagesTable, videosTable, videoTagsTable, videoType, externalOriginTable, episodesTable, seasonsTable, seriesTable, videoCategoriesTable, categoriesTable, moviesTable, videoCaptionsTable, tagsTable } from "@/database/schema"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireChannelManager, requireVideoManager } from "@/database/access"

export async function rawGetMyVideoChannel(actor: VideoActor) {
  const [c] = await rawVideoRows(
    getDatabase().select({id:channelsTable.id,handle:channelsTable.handle,name:channelsTable.name,description:channelsTable.description,avatarUrl:channelsTable.avatarUrl,bannerUrl:channelsTable.bannerUrl,visibility:channelsTable.visibility})
      .from(channelsTable).where(eq(channelsTable.ownerUserId,actor.id)).orderBy(asc(channelsTable.createdAt),asc(channelsTable.id)).limit(1)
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
      await tx.delete(channelMembersTable).where(and(eq(channelMembersTable.channelId,id),eq(channelMembersTable.userId,p.userId)))
    else
      await tx.insert(channelMembersTable).values({channelId:id,userId:p.userId,role:p.role})
        .onConflictDoUpdate({target:[channelMembersTable.channelId,channelMembersTable.userId],set:{role:p.role}})
    return { saved: true }
  })
}

export async function rawGetVideoChannel(handle: string) {
  const database = getDatabase()
  const readyAsset = exists(database.select({id:videoAssetsTable.id}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,videosTable.id),eq(videoAssetsTable.status,"ready"),sql`${videoAssetsTable.metadata}->>'source'='external-hls'`)))
  const publicVideos = database.select({value:sql<number>`count(*)::int`}).from(videosTable).where(and(eq(videosTable.channelId,channelsTable.id),eq(videosTable.status,"ready"),eq(videosTable.visibility,"public"),isNull(videosTable.deletedAt),or(isNotNull(videosTable.mediaAssetId),readyAsset),lte(videosTable.publishedAt,sql`now()`)))
  const publicViews = database.select({value:sql`coalesce(sum(${videosTable.viewCount}),0)::bigint`}).from(videosTable).where(and(eq(videosTable.channelId,channelsTable.id),isNull(videosTable.deletedAt),eq(videosTable.visibility,"public"),eq(videosTable.status,"ready")))
  const [c] = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    database.select({id:channelsTable.id,handle:channelsTable.handle,name:channelsTable.name,description:channelsTable.description,avatarUrl:channelsTable.avatarUrl,bannerUrl:channelsTable.bannerUrl,createdAt:channelsTable.createdAt,owner_subject:userTable.externalUserId,subscribers:sql`0`,videos:sql`(${publicVideos})`,views:sql`(${publicViews})`})
      .from(channelsTable).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId)).where(and(eq(channelsTable.handle,handle),eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt)))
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
      originalTitle: v.original_title ?? null,
      description: v.description,
      duration: Number(v.duration),
      publishedAt: v.published_at,
      thumbnailUrl: v.media_asset_id
        ? `/catalog/video/${v.id}/thumbnail`
        : (v.thumbnail_url as string | null | undefined) ?? null,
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

export function rawTrustedArtwork(column: SQLWrapper) {
  const origin = getDatabase().select({id:externalOriginTable.id}).from(externalOriginTable)
    .where(and(eq(externalOriginTable.url,sql`substring(${column} from '^https://[^/?#@]+')`),eq(externalOriginTable.enabled,true),isNull(externalOriginTable.deletedAt)))
  return or(sql`${column} like '/media/%'`,exists(origin))!
}
export const rawCatalogThumbnail = (videoId: SQLWrapper) => {
  const database = getDatabase()
  const readyAsset = database.select({id:videoAssetsTable.id}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,videoImagesTable.videoId),eq(videoAssetsTable.status,"ready"),sql`${videoAssetsTable.metadata}->>'source'='external-hls'`))
  const query = database.select({url:videoImagesTable.url}).from(videoImagesTable)
    .where(and(eq(videoImagesTable.videoId,videoId),eq(videoImagesTable.type,"thumbnail"),rawTrustedArtwork(videoImagesTable.url),exists(readyAsset)))
    .orderBy(desc(videoImagesTable.isDefault),asc(videoImagesTable.createdAt),asc(videoImagesTable.id)).limit(1)
  return sql<string|null>`(${query})`
}

export async function rawListVideoCatalog(raw: unknown) {
  const p = pageInput.parse(raw)
  const database = getDatabase()
  const readyAsset = database.select({id:videoAssetsTable.id}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,videosTable.id),eq(videoAssetsTable.status,"ready"),sql`${videoAssetsTable.metadata}->>'source'='external-hls'`))
  const hiddenParent = database.select({id:episodesTable.id}).from(episodesTable).innerJoin(seasonsTable,eq(seasonsTable.id,episodesTable.seasonId)).innerJoin(seriesTable,eq(seriesTable.id,episodesTable.seriesId))
    .where(and(eq(episodesTable.videoId,videosTable.id),or(isNotNull(seriesTable.deletedAt),isNotNull(seasonsTable.deletedAt),sql`${seriesTable.visibility} not in ('public','unlisted')`,sql`${seasonsTable.visibility} not in ('public','unlisted')`)))
  const category = database.select({id:categoriesTable.id}).from(videoCategoriesTable).innerJoin(categoriesTable,eq(categoriesTable.id,videoCategoriesTable.categoryId))
    .where(and(eq(videoCategoriesTable.videoId,videosTable.id),eq(categoriesTable.slug,p.category??""),eq(categoriesTable.isActive,true)))
  const condition = and(isNull(videosTable.deletedAt),eq(videosTable.visibility,"public"),eq(videosTable.status,"ready"),or(isNotNull(videosTable.mediaAssetId),exists(readyAsset)),lte(videosTable.publishedAt,sql`now()`),
    eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt),notExists(hiddenParent),
    p.type ? eq(videosTable.type,p.type):undefined,p.language?eq(videosTable.languageCode,p.language):undefined,p.channel?eq(channelsTable.handle,p.channel):undefined,
    p.q?sql`strpos(lower(${videosTable.title}||' '||coalesce(${videosTable.description},'')),lower(${p.q}))>0`:undefined,
    p.family==="true"?eq(videosTable.ageRating,"all"):undefined,p.category?exists(category):undefined)
  const candidates = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    database.select({...rawVideoSelection(videosTable),channel_name:channelsTable.name,handle:channelsTable.handle,avatar_url:channelsTable.avatarUrl,owner_subject:userTable.externalUserId,thumbnail_url:rawCatalogThumbnail(videosTable.id),total:sql`count(*) over()`})
      .from(videosTable).innerJoin(channelsTable,eq(channelsTable.id,videosTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId)).where(condition)
      .orderBy(desc(videosTable.publishedAt),desc(videosTable.id)).limit(p.limit).offset(p.offset)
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
  actor: VideoActor | null,
  movieInfo = false
) {
  if (movieInfo) {
    const [movie] = await rawVideoRows<{ video_id: string }>(
      getDatabase().select({video_id:moviesTable.videoId}).from(moviesTable).where(eq(moviesTable.id,id))
    )
    if (movie) id = movie.video_id
  }
  const v = await rawCheckVideoAccess(id, actor)
  const [captions, artwork, metadata] = await Promise.all([
    rawVideoRows(
      getDatabase().select({id:videoCaptionsTable.id,language:videoCaptionsTable.languageCode,label:videoCaptionsTable.label})
        .from(videoCaptionsTable).where(and(eq(videoCaptionsTable.videoId,id),eq(videoCaptionsTable.status,"ready"),isNotNull(videoCaptionsTable.vtt)))
    ),
    v.media_asset_id
      ? []
      : rawVideoRows(getDatabase().select({thumbnail_url:rawCatalogThumbnail(sql`${id}::uuid`)}).from(sql`(values (1)) as scalar_scope(value)`)),
    movieInfo
      ? rawVideoRows(getDatabase().select({tagline:moviesTable.tagline,release_date:moviesTable.releaseDate,country_code:moviesTable.countryCode,
          categories:sql`array(${getDatabase().select({name:categoriesTable.name}).from(videoCategoriesTable).innerJoin(categoriesTable,eq(categoriesTable.id,videoCategoriesTable.categoryId)).where(and(eq(videoCategoriesTable.videoId,videosTable.id),eq(categoriesTable.isActive,true))).orderBy(desc(videoCategoriesTable.isPrimary),asc(categoriesTable.name))})`,
          tags:sql`array(${getDatabase().select({name:tagsTable.name}).from(videoTagsTable).innerJoin(tagsTable,eq(tagsTable.id,videoTagsTable.tagId)).where(eq(videoTagsTable.videoId,videosTable.id)).orderBy(asc(tagsTable.name))})`,
        }).from(videosTable).leftJoin(moviesTable,eq(moviesTable.videoId,videosTable.id)).where(eq(videosTable.id,id)))
      : [],
  ])
  return {
    data: {
      ...rawVideoDto({ ...v, thumbnail_url: artwork[0]?.thumbnail_url }),
      captions,
      version: v.version,
      ...(movieInfo ? { movie: metadata[0] } : {}),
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
    getDatabase().insert(channelsTable).values({ownerUserId:actor.id,handle:p.handle,name:p.name,description:p.description}).returning(rawVideoSelection(channelsTable))
  )
  return { data: row }
}

export async function rawListVideoStudio(actor: VideoActor) {
  return {
    data: await rawVideoRows(
      getDatabase().select({...rawVideoSelection(videosTable),channel_name:channelsTable.name,handle:channelsTable.handle}).from(videosTable)
        .innerJoin(channelsTable,eq(channelsTable.id,videosTable.channelId)).leftJoin(channelMembersTable,and(eq(channelMembersTable.channelId,channelsTable.id),eq(channelMembersTable.userId,actor.id)))
        .where(and(isNull(videosTable.deletedAt),or(eq(channelsTable.ownerUserId,actor.id),inArray(channelMembersTable.role,["owner","admin","editor"]))))
        .orderBy(desc(videosTable.updatedAt)).limit(100)
    ),
    channels: await rawVideoRows(
      getDatabase().select(rawVideoSelection(channelsTable)).from(channelsTable)
        .leftJoin(channelMembersTable,and(eq(channelMembersTable.channelId,channelsTable.id),eq(channelMembersTable.userId,actor.id)))
        .where(or(eq(channelsTable.ownerUserId,actor.id),inArray(channelMembersTable.role,["owner","admin","editor"]))).orderBy(desc(channelsTable.createdAt))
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
      tx.insert(videosTable).values({id,channelId:p.channelId,title:p.title,description:p.description,type:p.type,slug:id,languageCode:p.languageCode,ageRating:p.ageRating}).returning(rawVideoSelection(videosTable))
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
      tx.update(videosTable).set({title:p.title,description:p.description,type:p.type,languageCode:p.languageCode,ageRating:p.ageRating,version:sql`${videosTable.version}+1`,updatedAt:sql`now()`})
        .where(and(eq(videosTable.id,id),eq(videosTable.version,p.version))).returning(rawVideoSelection(videosTable))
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
      tx.update(videosTable).set({mediaAssetId:p.assetId,mediaOwnerSubject:actor.subject,status:"processing",visibility:"draft",version:sql`${videosTable.version}+1`,updatedAt:sql`now()`})
        .where(and(eq(videosTable.id,id),eq(videosTable.version,p.version))).returning(rawVideoSelection(videosTable))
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
      tx.update(videosTable).set({status:state.status==="ready"?"ready":state.status==="failed"?"failed":"processing",duration:Math.ceil(state.duration||0),version:sql`${videosTable.version}+1`,updatedAt:sql`now()`})
        .where(and(eq(videosTable.id,id),eq(videosTable.version,v.version))).returning(rawVideoSelection(videosTable))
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
        getDatabase().select({id:episodesTable.id}).from(episodesTable).innerJoin(seasonsTable,eq(seasonsTable.id,episodesTable.seasonId)).innerJoin(seriesTable,eq(seriesTable.id,episodesTable.seriesId))
          .where(and(eq(episodesTable.videoId,id),isNull(seriesTable.deletedAt),isNull(seasonsTable.deletedAt),inArray(seriesTable.visibility,["public","unlisted"]),inArray(seasonsTable.visibility,["public","unlisted"])))
      )
      if (!episode) rawVideoError(409, "published_series_episode_required")
    }
  }
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [updated] = await rawVideoRows<VideoRecord>(
      tx.update(videosTable).set({visibility:p.visibility,publishedAt:["public","unlisted","private"].includes(p.visibility)?sql`coalesce(${videosTable.publishedAt},now())`:null,
        scheduledAt:p.scheduledAt?new Date(p.scheduledAt):null,version:sql`${videosTable.version}+1`,updatedAt:sql`now()`})
        .where(and(eq(videosTable.id,id),eq(videosTable.version,p.version))).returning(rawVideoSelection(videosTable))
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
      tx.update(videosTable).set({deletedAt:sql`now()`,visibility:"private",version:sql`${videosTable.version}+1`}).where(eq(videosTable.id,id)).returning({version:videosTable.version})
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
    await tx.insert(videoCaptionsTable).values({videoId:id,languageCode:p.language,label:p.label,url:"/internal/catalog/video/"+id+"/caption/"+p.language,status:"ready",vtt:p.vtt})
      .onConflictDoUpdate({target:[videoCaptionsTable.videoId,videoCaptionsTable.languageCode],set:{label:p.label,vtt:p.vtt,status:"ready",updatedAt:sql`now()`}})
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
    getDatabase().select({vtt:videoCaptionsTable.vtt}).from(videoCaptionsTable)
      .where(and(eq(videoCaptionsTable.videoId,id),eq(videoCaptionsTable.languageCode,language),eq(videoCaptionsTable.status,"ready")))
  )
  if (!c?.vtt) rawVideoError(404, "caption_not_found")
  return String(c.vtt)
}

export async function rawReconcileVideoProcessing() {
  const [v] = await rawVideoRows(
    getDatabase().select({id:videosTable.id,version:videosTable.version,media_asset_id:videosTable.mediaAssetId,media_owner_subject:videosTable.mediaOwnerSubject}).from(videosTable)
      .where(and(eq(videosTable.status,"processing"),isNotNull(videosTable.mediaAssetId),isNull(videosTable.deletedAt),lt(videosTable.updatedAt,sql`now()-interval '5 seconds'`)))
      .orderBy(asc(videosTable.updatedAt),asc(videosTable.id)).limit(1)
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
        tx.update(videosTable).set({status:state.status as "processing"|"ready"|"failed",duration:state.status==="ready"?Math.ceil(state.duration):0,updatedAt:sql`now()`,version:sql`${videosTable.version}+${state.status==="processing"?0:1}`})
          .where(and(eq(videosTable.id,String(v.id)),eq(videosTable.version,Number(v.version)),eq(videosTable.status,"processing"),isNull(videosTable.deletedAt))).returning({version:videosTable.version})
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
    await getDatabase().update(videosTable).set({updatedAt:sql`now()`}).where(and(eq(videosTable.id,String(v.id)),eq(videosTable.version,Number(v.version)),eq(videosTable.status,"processing")))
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

const queryBuilder = new QueryBuilder()
const recommendationThumbnailUrl = sql<string|null>`(${queryBuilder.select({url:videoImagesTable.url}).from(videoImagesTable)
  .where(and(eq(videoImagesTable.videoId,videosTable.id),eq(videoImagesTable.type,"thumbnail")))
  .orderBy(desc(videoImagesTable.isDefault),asc(videoImagesTable.createdAt)).limit(1)})`


const duration = sql<number>`COALESCE(
  NULLIF(${videosTable.duration}, 0),
  (${queryBuilder.select({duration:sql`nullif(${videoAssetsTable.duration},0)`}).from(videoAssetsTable)
    .where(eq(videoAssetsTable.videoId,videosTable.id)).orderBy(desc(videoAssetsTable.updatedAt)).limit(1)}),
  0
)`.mapWith(Number)

const views = sql<number>`(${queryBuilder.select({views:sql`coalesce(sum(${videoDailyStatsTable.views}),0)::int`})
  .from(videoDailyStatsTable).where(eq(videoDailyStatsTable.videoId,videosTable.id))})`.mapWith(Number)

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

  const candidateTags = alias(videoTagsTable,"candidate_tags"), sourceTags = alias(videoTagsTable,"source_tags")
  const commonTagCount = sql<number>`(${queryBuilder.select({count:sql`count(*)::int`}).from(candidateTags)
    .where(and(eq(candidateTags.videoId,videosTable.id),inArray(candidateTags.tagId,
      queryBuilder.select({tagId:sourceTags.tagId}).from(sourceTags).where(eq(sourceTags.videoId,source.id)))) )})`.mapWith(Number)

  const sourceWords = queryBuilder.selectDistinct({word:sql<string>`word`.as("word")})
    .from(sql`regexp_split_to_table(lower(${source.title}), '[[:space:][:punct:]]+') as word`)
    .where(sql`length(word)>=2`).as("source_words")
  const commonTitleWordCount = sql<number>`(${queryBuilder.select({count:sql`count(*)::int`}).from(sourceWords)
    .where(sql`lower(${videosTable.title}) like '%' || ${sourceWords.word} || '%'`)})`.mapWith(Number)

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

const thumbnailUrl = recommendationThumbnailUrl

const playbackId = sql<string | null>`NULL`

const sourceUrl = sql<string | null>`NULL`

const videoDuration = duration

const totalViews = views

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
  tx: Pick<Database, "select"> = getDatabase()
) {
  const [v] = await rawVideoRows<VideoRecord>(
    tx.select({...rawVideoSelection(videosTable),channel_name:channelsTable.name,handle:channelsTable.handle,avatar_url:channelsTable.avatarUrl,channel_visibility:channelsTable.visibility,
      owner_subject:userTable.externalUserId,owner_status:userTable.status,owner_deleted_at:userTable.deletedAt,
      parent_visible:notExists(tx.select({id:episodesTable.id}).from(episodesTable).innerJoin(seasonsTable,eq(seasonsTable.id,episodesTable.seasonId)).innerJoin(seriesTable,eq(seriesTable.id,episodesTable.seriesId))
        .where(and(eq(episodesTable.videoId,videosTable.id),or(isNotNull(seriesTable.deletedAt),isNotNull(seasonsTable.deletedAt),sql`${seriesTable.visibility} not in ('public','unlisted')`,sql`${seasonsTable.visibility} not in ('public','unlisted')`)))),
    }).from(videosTable).innerJoin(channelsTable,eq(channelsTable.id,videosTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId)).where(and(eq(videosTable.id,id),isNull(videosTable.deletedAt)))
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

export function rawPublicCatalogConditions() {
  const db = getDatabase()
  const hls = db.select({id:videoAssetsTable.id}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,videosTable.id),eq(videoAssetsTable.status,"ready"),sql`${videoAssetsTable.metadata}->>'source'='external-hls'`))
  const parent = db.select({id:episodesTable.id}).from(episodesTable).innerJoin(seasonsTable,eq(seasonsTable.id,episodesTable.seasonId)).innerJoin(seriesTable,eq(seriesTable.id,episodesTable.seriesId))
    .where(and(eq(episodesTable.videoId,videosTable.id),or(isNotNull(seriesTable.deletedAt),isNotNull(seasonsTable.deletedAt),sql`${seriesTable.visibility} not in ('public','unlisted')`,sql`${seasonsTable.visibility} not in ('public','unlisted')`)))
  return and(isNull(videosTable.deletedAt),eq(videosTable.status,"ready"),eq(videosTable.visibility,"public"),or(isNotNull(videosTable.mediaAssetId),exists(hls)),lte(videosTable.publishedAt,sql`now()`),eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt),notExists(parent))
}

function rawPublicCatalogQuery() {
  return getDatabase().select({...rawVideoSelection(videosTable),channel_name:channelsTable.name,handle:channelsTable.handle,avatar_url:channelsTable.avatarUrl,owner_subject:userTable.externalUserId})
    .from(videosTable).innerJoin(channelsTable,eq(channelsTable.id,videosTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId))
}

export function rawSearchPublicVideoRows(ids: string[], type?: string, language?: string) {
  return rawVideoRows<Record<string,unknown>&{id:unknown;owner_subject:unknown}>(rawPublicCatalogQuery().where(and(rawPublicCatalogConditions(),inArray(videosTable.id,ids),
    type&&type!=="all"?eq(sql`${videosTable.type}::text`,type):undefined,language?eq(videosTable.languageCode,language):undefined))
    .orderBy(desc(videosTable.publishedAt),desc(videosTable.id)))
}

export function rawRecommendPublicVideoRows(id:string, source:VideoRecord) {
  const candidate = alias(videoTagsTable,"recommendation_candidate"), original=alias(videoTagsTable,"recommendation_source")
  const tags = queryBuilder.select({count:count()}).from(candidate).where(and(eq(candidate.videoId,videosTable.id),inArray(candidate.tagId,queryBuilder.select({tagId:original.tagId}).from(original).where(eq(original.videoId,id)))))
  const words = queryBuilder.selectDistinct({word:sql<string>`word`.as("word")}).from(sql`regexp_split_to_table(lower(${source.title}), '[[:space:][:punct:]]+') word`).where(sql`length(word)>=2`).as("words")
  const commonWords = queryBuilder.select({count:count()}).from(words).where(sql`strpos(lower(${videosTable.title}),${words.word})>0`)
  const score = sql`(case when ${videosTable.channelId}=${source.channel_id}::uuid then 100 else 0 end)+(case when ${videosTable.type}::text=${source.type} then 10 else 0 end)+(case when ${videosTable.languageCode}=${source.language_code} then 20 else 0 end)+50*(${tags})+25*(${commonWords})`
  return rawVideoRows<Record<string,unknown>&{id:unknown;owner_subject:unknown}>(rawPublicCatalogQuery().where(and(rawPublicCatalogConditions(),ne(videosTable.id,id)))
    .orderBy(desc(score),desc(videosTable.publishedAt),desc(videosTable.id)).limit(24))
}
