import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireVideoManager, requireVideoViewer } from "@/database/access"
import { videoTagsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video tag",
  {
    table: videoTagsTable,
    keys: [
      crudKey("videoId", videoTagsTable.videoId),
      crudKey("tagId", videoTagsTable.tagId),
    ],
    createFields: ["videoId", "tagId"],
    updateFields: [],
    orderBy: videoTagsTable.tagId,
  },
  {
    read: async (row, actor) =>
      requireVideoViewer(value(row, "videoId"), actor),
    create: async (payload, actor) =>
      requireVideoManager(value(payload, "videoId"), actor),
    mutate: async (row, actor) =>
      requireVideoManager(value(row, "videoId"), actor),
  }
)

export async function listVideoTags(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getVideoTag(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createVideoTag(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateVideoTag(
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

export async function deleteVideoTag(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
