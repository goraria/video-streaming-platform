import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
  value,
} from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoViewEventsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video view event",
  {
    table: videoViewEventsTable,
    keys: [crudKey("id", videoViewEventsTable.id)],
    createFields: [
      "videoId",
      "userId",
      "sessionId",
      "viewerHash",
      "startedAt",
      "endedAt",
      "watchSeconds",
      "completionPercent",
      "source",
      "deviceType",
      "countryCode",
    ],
    updateFields: [
      "endedAt",
      "watchSeconds",
      "completionPercent",
      "source",
      "deviceType",
      "countryCode",
    ],
    dateFields: ["startedAt", "endedAt"],
    orderBy: videoViewEventsTable.createdAt,
  },
  {
    read: async (row, actor) => {
      if (row.userId === actor.userId || actor.isAdmin) return
      await requireVideoManager(value(row, "videoId"), actor)
    },
    create: (payload, actor) => {
      if (!payload.userId) payload.userId = actor.userId
      requireOwnedField(payload, "userId", actor)
    },
    mutate: async (row, actor) => {
      if (row.userId === actor.userId || actor.isAdmin) return
      await requireVideoManager(value(row, "videoId"), actor)
    },
  }
)

export async function rawListVideoViewEvents(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoViewEvent(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoViewEvent(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoViewEvent(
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

export async function rawDeleteVideoViewEvent(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
