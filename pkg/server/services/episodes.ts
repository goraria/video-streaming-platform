import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import {
  requireSeriesManager,
  requireVideoManager,
  requireVideoViewer,
} from "@/database/access"
import { episodesTable } from "@/database/schema"

const repository = createCrudRepository(
  "episode",
  {
    table: episodesTable,
    keys: [crudKey("id", episodesTable.id)],
    createFields: [
      "seriesId",
      "seasonId",
      "videoId",
      "number",
      "absoluteNumber",
      "airDate",
    ],
    updateFields: ["number", "absoluteNumber", "airDate"],
    orderBy: episodesTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) =>
      requireVideoViewer(value(row, "videoId"), actor),
    create: async (payload, actor) => {
      await requireSeriesManager(value(payload, "seriesId"), actor)
      await requireVideoManager(value(payload, "videoId"), actor)
    },
    mutate: async (row, actor) => {
      await requireSeriesManager(value(row, "seriesId"), actor)
      await requireVideoManager(value(row, "videoId"), actor)
    },
  }
)

export async function listEpisodes(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getEpisode(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createEpisode(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateEpisode(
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

export async function deleteEpisode(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
