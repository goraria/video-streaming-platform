import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, value } from "@/database/crud"
import { requireSeriesManager, requireVideoManager, requireVideoViewer } from "@/database/access"
import { episodesTable, seasonsTable, videosTable } from "@/database/schema"
import { getDatabase } from "@/database"
import { alias } from "drizzle-orm/pg-core"
import "server-only"
import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm"
import { rawCheckVideoAccess, type VideoActor } from "@/models/index"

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
  const nextEpisode = alias(episodesTable, "next_episode")
  const nextSeason = alias(seasonsTable, "next_season")
  const episodes = await getDatabase().select({ video_id: nextEpisode.videoId, title: videosTable.title })
    .from(episodesTable)
    .innerJoin(seasonsTable, eq(seasonsTable.id, episodesTable.seasonId))
    .innerJoin(nextEpisode, eq(nextEpisode.seriesId, episodesTable.seriesId))
    .innerJoin(nextSeason, eq(nextSeason.id, nextEpisode.seasonId))
    .innerJoin(videosTable, eq(videosTable.id, nextEpisode.videoId))
    .where(and(eq(episodesTable.videoId, id), or(gt(nextSeason.number, seasonsTable.number),
      and(eq(nextSeason.number, seasonsTable.number), gt(nextEpisode.number, episodesTable.number))),
      inArray(nextSeason.visibility, ["public", "unlisted"]), isNull(nextSeason.deletedAt)))
    .orderBy(asc(nextSeason.number), asc(nextEpisode.number)).limit(20)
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
