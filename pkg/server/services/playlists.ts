import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireOwnedField,
} from "@/database/crud"
import { playlistsTable } from "@/database/schema"

const repository = createCrudRepository(
  "playlist",
  {
    table: playlistsTable,
    keys: [crudKey("id", playlistsTable.id)],
    createFields: [
      "ownerUserId",
      "channelId",
      "name",
      "description",
      "visibility",
      "thumbnailUrl",
    ],
    updateFields: [
      "channelId",
      "name",
      "description",
      "visibility",
      "thumbnailUrl",
      "deletedAt",
    ],
    dateFields: ["deletedAt"],
    orderBy: playlistsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: (row, actor) => {
      if (row.visibility === "public") return
      requireOwnedField(row, "ownerUserId", actor)
    },
    create: (payload, actor) =>
      requireOwnedField(payload, "ownerUserId", actor),
    mutate: (row, actor) => requireOwnedField(row, "ownerUserId", actor),
  }
)

export async function listPlaylists(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getPlaylist(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createPlaylist(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updatePlaylist(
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

export async function deletePlaylist(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
