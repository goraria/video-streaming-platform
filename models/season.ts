import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireSeriesManager, requireSeriesViewer } from "@/database/access"
import { seasonsTable } from "@/database/schema"

const repository = createCrudRepository(
  "season",
  {
    table: seasonsTable,
    keys: [crudKey("id", seasonsTable.id)],
    createFields: [
      "seriesId",
      "number",
      "title",
      "description",
      "posterUrl",
      "trailerUrl",
      "releaseDate",
      "visibility",
      "publishedAt",
    ],
    updateFields: [
      "number",
      "title",
      "description",
      "posterUrl",
      "trailerUrl",
      "releaseDate",
      "visibility",
      "publishedAt",
      "deletedAt",
    ],
    dateFields: ["publishedAt", "deletedAt"],
    orderBy: seasonsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (row.visibility === "public") return
      await requireSeriesViewer(value(row, "seriesId"), actor)
    },
    create: async (payload, actor) =>
      requireSeriesManager(value(payload, "seriesId"), actor),
    mutate: async (row, actor) =>
      requireSeriesManager(value(row, "seriesId"), actor),
  }
)

export async function rawListSeasons(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetSeason(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateSeason(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateSeason(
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

export async function rawDeleteSeason(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
