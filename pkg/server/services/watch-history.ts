import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
} from "@/database/crud"
import { watchHistoryTable } from "@/database/schema"

const repository = createCrudRepository(
  "watch history",
  {
    table: watchHistoryTable,
    keys: [
      crudKey("userId", watchHistoryTable.userId),
      crudKey("videoId", watchHistoryTable.videoId),
    ],
    createFields: [
      "userId",
      "videoId",
      "lastPositionSeconds",
      "watchedSeconds",
      "completed",
      "lastWatchedAt",
    ],
    updateFields: [
      "lastPositionSeconds",
      "watchedSeconds",
      "completed",
      "lastWatchedAt",
    ],
    dateFields: ["lastWatchedAt"],
    orderBy: watchHistoryTable.lastWatchedAt,
    touchUpdatedAt: true,
  },
  {
    read: (row, actor) => requireOwnedField(row, "userId", actor),
    create: (payload, actor) => requireOwnedField(payload, "userId", actor),
    mutate: (row, actor) => requireOwnedField(row, "userId", actor),
  }
)

export async function listWatchHistory(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getWatchHistory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createWatchHistory(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateWatchHistory(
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

export async function deleteWatchHistory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
