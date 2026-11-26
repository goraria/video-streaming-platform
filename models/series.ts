import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireChannelManager, requireSeriesManager } from "@/database/access"
import { seriesTable } from "@/database/schema"

const repository = createCrudRepository(
  "series",
  {
    table: seriesTable,
    keys: [crudKey("id", seriesTable.id)],
    createFields: [
      "channelId",
      "title",
      "originalTitle",
      "slug",
      "description",
      "status",
      "visibility",
      "originalLanguage",
      "ageRating",
      "posterUrl",
      "backdropUrl",
      "trailerUrl",
      "releaseDate",
      "endDate",
      "isPremium",
      "isFeatured",
      "metadata",
      "publishedAt",
    ],
    updateFields: [
      "title",
      "originalTitle",
      "slug",
      "description",
      "status",
      "visibility",
      "originalLanguage",
      "ageRating",
      "posterUrl",
      "backdropUrl",
      "trailerUrl",
      "releaseDate",
      "endDate",
      "isPremium",
      "isFeatured",
      "metadata",
      "publishedAt",
      "deletedAt",
    ],
    dateFields: ["publishedAt", "deletedAt"],
    orderBy: seriesTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (row.visibility === "public") return
      await requireSeriesManager(value(row, "id"), actor)
    },
    create: async (payload, actor) =>
      requireChannelManager(value(payload, "channelId"), actor),
    mutate: async (row, actor) => requireSeriesManager(value(row, "id"), actor),
  }
)

export async function rawListSeries(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetSeries(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateSeries(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateSeries(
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

export async function rawDeleteSeries(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
