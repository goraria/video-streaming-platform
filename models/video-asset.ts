import "server-only"
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { rawCheckVideoAccess, rawVideoRows, rawVideoSelection, rawVideoError, rawEnqueueVideoEvent, type VideoActor } from "@/models/index"
import { hlsInput } from "@/schemas/gorbox"
import { rawRequireExternalHttpsUrl } from "@/services/external-origin"
import { fetchExternalHttps } from "@gorth-com/principle/modules/http/external-https"
import { parseHlsUrl, probeHls } from "@/utils/hls"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoAssetsTable, videosTable } from "@/database/schema"

export async function rawAttachStudioHls(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const p = hlsInput.parse(raw),
    v = await rawCheckVideoAccess(id, actor, true)
  if (v.version !== p.version) rawVideoError(409, "version_conflict")
  if (v.media_asset_id) rawVideoError(409, "media_source_already_attached")
  const [saved] = p.url
    ? []
    : await rawVideoRows<{ url: string }>(
        getDatabase().select({url:videoAssetsTable.url}).from(videoAssetsTable)
          .where(and(eq(videoAssetsTable.videoId,id),isNotNull(videoAssetsTable.url)))
          .orderBy(desc(videoAssetsTable.updatedAt),desc(videoAssetsTable.id)).limit(1)
      )
  let url: string
  try {
    url = parseHlsUrl(p.url ?? saved?.url ?? "")
    await rawRequireExternalHttpsUrl(url)
  } catch {
    rawVideoError(400, "hls_origin_not_allowed")
  }
  try {
    await probeHls(url, fetchExternalHttps)
  } catch {
    rawVideoError(422, "hls_validation_failed")
  }
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [updated] = await rawVideoRows(
      tx.update(videosTable).set({status:"ready",visibility:"draft",publishedAt:null,duration:p.duration,version:sql`${videosTable.version}+1`,updatedAt:sql`now()`})
        .where(and(eq(videosTable.id,id),eq(videosTable.version,p.version),isNull(videosTable.mediaAssetId))).returning(rawVideoSelection(videosTable))
    )
    if (!updated) rawVideoError(409, "version_conflict")
    await tx.update(videoAssetsTable).set({status:"errored",updatedAt:sql`now()`})
      .where(and(eq(videoAssetsTable.videoId,id),sql`${videoAssetsTable.metadata}->>'source'='external-hls'`))
    await tx.insert(videoAssetsTable).values({videoId:id,provider:"media",url,status:"ready",metadata:{source:"external-hls"},duration:p.duration})
    await rawEnqueueVideoEvent(tx, id, "publish", Number(updated.version))
    return { data: updated }
  })
}
export async function rawGetStoredHls(id: string) {
  const [asset] = await rawVideoRows<{
    url: string
  }>(getDatabase().select({url:videoAssetsTable.url}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,id),eq(videoAssetsTable.status,"ready"),
    sql`nullif(btrim(${videoAssetsTable.url}), '') is not null`,sql`${videoAssetsTable.metadata}->>'source'='external-hls'`))
    .orderBy(desc(videoAssetsTable.updatedAt),desc(videoAssetsTable.id)).limit(1))
  if (asset) return storedHlsDelivery(asset.url)

  // The Media migration retired the provider but preserved its original URL.
  // Recover only explicitly retired HLS sources for videos already eligible for delivery.
  const [legacy] = await rawVideoRows<{ url: string }>(
    getDatabase().select({url:videoAssetsTable.url}).from(videoAssetsTable).where(and(eq(videoAssetsTable.videoId,id),eq(videoAssetsTable.status,"errored"),
      eq(videoAssetsTable.errorCode,"media_reupload_required"),sql`split_part(${videoAssetsTable.url},'?',1) ~* '[.]m3u8$'`))
      .orderBy(desc(videoAssetsTable.updatedAt),desc(videoAssetsTable.id)).limit(1)
  )
  if (!legacy) rawVideoError(409, "video_not_ready")
  return storedHlsDelivery(legacy.url)
}

async function storedHlsDelivery(source: string) {
  let url: string
  try {
    url = parseHlsUrl(source)
    await rawRequireExternalHttpsUrl(url)
  } catch {
    rawVideoError(503, "hls_origin_not_allowed")
  }
  return {
    url,
    expiresIn: 120,
    contentType: "application/vnd.apple.mpegurl" as const,
  }
}

const repository = createCrudRepository(
  "video asset",
  {
    table: videoAssetsTable,
    keys: [crudKey("id", videoAssetsTable.id)],
    createFields: [
      "videoId",
      "provider",
      "uploadId",
      "assetId",
      "playbackId",
      "url",
      "trackId",
      "status",
      "aspectRatio",
      "duration",
      "maxResolution",
      "errorCode",
      "errorMessage",
      "metadata",
    ],
    updateFields: [
      "provider",
      "uploadId",
      "assetId",
      "playbackId",
      "url",
      "trackId",
      "status",
      "aspectRatio",
      "duration",
      "maxResolution",
      "errorCode",
      "errorMessage",
      "metadata",
    ],
    orderBy: videoAssetsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) =>
      requireVideoManager(value(row, "videoId"), actor),
    create: async (payload, actor) =>
      requireVideoManager(value(payload, "videoId"), actor),
    mutate: async (row, actor) =>
      requireVideoManager(value(row, "videoId"), actor),
  }
)

export async function rawListVideoAssets(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoAsset(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoAsset(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoAsset(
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

export async function rawDeleteVideoAsset(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
