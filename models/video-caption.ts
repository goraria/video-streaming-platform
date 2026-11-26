import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireVideoManager, requireVideoViewer } from "@/database/access"
import { videoCaptionsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video caption",
  {
    table: videoCaptionsTable,
    keys: [crudKey("id", videoCaptionsTable.id)],
    createFields: [
      "videoId",
      "languageCode",
      "label",
      "url",
      "providerTrackId",
      "status",
      "isDefault",
    ],
    updateFields: [
      "languageCode",
      "label",
      "url",
      "providerTrackId",
      "status",
      "isDefault",
    ],
    orderBy: videoCaptionsTable.createdAt,
    touchUpdatedAt: true,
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

export async function rawListVideoCaptions(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoCaption(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoCaption(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoCaption(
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

export async function rawDeleteVideoCaption(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
