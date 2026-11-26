import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
  value,
} from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoReportsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video report",
  {
    table: videoReportsTable,
    keys: [crudKey("id", videoReportsTable.id)],
    createFields: ["videoId", "reporterUserId", "reason", "description"],
    updateFields: [
      "reason",
      "description",
      "status",
      "reviewedByUserId",
      "reviewedAt",
    ],
    dateFields: ["reviewedAt"],
    orderBy: videoReportsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (row.reporterUserId === actor.userId || actor.isAdmin) return
      await requireVideoManager(value(row, "videoId"), actor)
    },
    create: (payload, actor) =>
      requireOwnedField(payload, "reporterUserId", actor),
    mutate: async (row, actor) => {
      if (actor.isAdmin) return
      await requireVideoManager(value(row, "videoId"), actor)
    },
  }
)

export async function rawListVideoReports(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoReport(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoReport(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoReport(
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

export async function rawDeleteVideoReport(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
