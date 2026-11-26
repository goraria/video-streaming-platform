import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoAssetsTable } from "@/database/schema"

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

export async function listVideoAssets(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getVideoAsset(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createVideoAsset(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateVideoAsset(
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

export async function deleteVideoAsset(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
