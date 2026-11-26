import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
  value,
} from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoUploadsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video upload",
  {
    table: videoUploadsTable,
    keys: [crudKey("id", videoUploadsTable.id)],
    createFields: [
      "videoId",
      "userId",
      "provider",
      "providerUploadId",
      "uploadUrl",
      "status",
      "expiresAt",
    ],
    updateFields: ["providerUploadId", "uploadUrl", "status", "expiresAt"],
    dateFields: ["expiresAt"],
    orderBy: videoUploadsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (row.userId === actor.userId || actor.isAdmin) return
      await requireVideoManager(value(row, "videoId"), actor)
    },
    create: async (payload, actor) => {
      requireOwnedField(payload, "userId", actor)
      await requireVideoManager(value(payload, "videoId"), actor)
    },
    mutate: async (row, actor) => {
      requireOwnedField(row, "userId", actor)
      await requireVideoManager(value(row, "videoId"), actor)
    },
  }
)

export async function rawListVideoUploads(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoUpload(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoUpload(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoUpload(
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

export async function rawDeleteVideoUpload(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
