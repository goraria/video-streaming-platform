import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requirePlaylistOwner } from "@/database/access"
import { playlistVideosTable } from "@/database/schema"

const repository = createCrudRepository(
  "playlist video",
  {
    table: playlistVideosTable,
    keys: [
      crudKey("playlistId", playlistVideosTable.playlistId),
      crudKey("videoId", playlistVideosTable.videoId),
    ],
    createFields: ["playlistId", "videoId", "position", "addedByUserId"],
    updateFields: ["position", "addedByUserId"],
    orderBy: playlistVideosTable.createdAt,
  },
  {
    read: async (row, actor) =>
      requirePlaylistOwner(value(row, "playlistId"), actor),
    create: async (payload, actor) =>
      requirePlaylistOwner(value(payload, "playlistId"), actor),
    mutate: async (row, actor) =>
      requirePlaylistOwner(value(row, "playlistId"), actor),
  }
)

export async function rawListPlaylistVideos(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetPlaylistVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreatePlaylistVideo(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdatePlaylistVideo(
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

export async function rawDeletePlaylistVideo(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
