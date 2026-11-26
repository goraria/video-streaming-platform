import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireSeriesManager, requireVideoManager, requireVideoViewer } from "@/database/access"
import { episodesTable } from "@/database/schema"
import "server-only"
import { sql } from "drizzle-orm"
import { rawVideoRows, rawCheckVideoAccess, type VideoActor } from "@/models/index"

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

export async function rawListEpisodes(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetEpisode(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateEpisode(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateEpisode(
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

export async function rawDeleteEpisode(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawGetNextVideoEpisode(
  id: string,
  actor: VideoActor | null
) {
  await rawCheckVideoAccess(id, actor)
  const episodes = await rawVideoRows(
    sql`SELECT n.video_id,v.title FROM episode e JOIN season se ON se.id=e.season_id JOIN episode n ON n.series_id=e.series_id JOIN season ns ON ns.id=n.season_id JOIN video v ON v.id=n.video_id WHERE e.video_id=${id}::uuid AND (ns.number,n.number)>(se.number,e.number) AND ns.visibility IN('public','unlisted') AND ns.deleted_at IS NULL ORDER BY ns.number,n.number LIMIT 20`
  )
  for (const e of episodes) {
    try {
      await rawCheckVideoAccess(String(e.video_id), actor)
      return { data: e }
    } catch (error) {
      if (
        !error ||
        typeof error !== "object" ||
        !("status" in error) ||
        error.status !== 404
      )
        throw error
    }
  }
  return { data: null }
}
