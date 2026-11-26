import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { rawCheckVideoAccess, rawVideoRows, rawVideoError, rawEnqueueVideoEvent, type VideoActor } from "@/models/index"
import { hlsInput } from "@/schemas/gorbox"
import { hlsOrigins } from "@/utils/environment"
import { parseHlsUrl, probeHls } from "@/utils/hls"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoAssetsTable } from "@/database/schema"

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
        sql`SELECT url FROM video_asset WHERE video_id=${id}::uuid AND url IS NOT NULL ORDER BY updated_at DESC,id DESC LIMIT 1`
      )
  let url: string
  try {
    url = parseHlsUrl(p.url ?? saved?.url ?? "", hlsOrigins)
  } catch {
    rawVideoError(400, "hls_origin_not_allowed")
  }
  try {
    await probeHls(url)
  } catch {
    rawVideoError(422, "hls_validation_failed")
  }
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoAccess(id, actor, true, tx)
    const [updated] = await rawVideoRows(
      sql`UPDATE video SET status='ready',visibility='draft',published_at=NULL,duration=${p.duration},version=version+1,updated_at=now()
      WHERE id=${id}::uuid AND version=${p.version} AND media_asset_id IS NULL RETURNING *`,
      tx
    )
    if (!updated) rawVideoError(409, "version_conflict")
    await tx.execute(
      sql`UPDATE video_asset SET status='errored',updated_at=now() WHERE video_id=${id}::uuid AND metadata->>'source'='external-hls'`
    )
    await tx.execute(sql`INSERT INTO video_asset(video_id,provider,url,status,metadata,duration)
      VALUES(${id}::uuid,'media',${url},'ready','{"source":"external-hls"}'::jsonb,${p.duration})`)
    await rawEnqueueVideoEvent(tx, id, "publish", Number(updated.version))
    return { data: updated }
  })
}
export async function rawGetStoredHls(id: string) {
  const [asset] = await rawVideoRows<{
    url: string
  }>(sql`SELECT url FROM video_asset WHERE video_id=${id}::uuid AND status='ready'
    AND metadata->>'source'='external-hls' ORDER BY updated_at DESC,id DESC LIMIT 1`)
  if (!asset) rawVideoError(409, "video_not_ready")
  let url: string
  try {
    url = parseHlsUrl(asset.url, hlsOrigins)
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
