import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireVideoManager } from "@/database/access"
import { videoDailyStatsTable } from "@/database/schema"

const repository = createCrudRepository(
  "video daily stat",
  {
    table: videoDailyStatsTable,
    keys: [
      crudKey("videoId", videoDailyStatsTable.videoId),
      crudKey("date", videoDailyStatsTable.date, "text"),
    ],
    createFields: [
      "videoId",
      "date",
      "views",
      "uniqueViewers",
      "watchSeconds",
      "likes",
      "comments",
      "impressions",
      "clicks",
    ],
    updateFields: [
      "views",
      "uniqueViewers",
      "watchSeconds",
      "likes",
      "comments",
      "impressions",
      "clicks",
    ],
    orderBy: videoDailyStatsTable.date,
  },
  {
    read: async (row, actor) =>
      requireVideoManager(value(row, "videoId"), actor),
    create: async (payload, actor) =>
      requireVideoManager(value(payload, "videoId"), actor),
    mutate: async (row, actor) =>
      requireVideoManager(value(row, "videoId"), actor),
  }
)

export async function rawListVideoDailyStats(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetVideoDailyStat(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateVideoDailyStat(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateVideoDailyStat(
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

export async function rawDeleteVideoDailyStat(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
