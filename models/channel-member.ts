import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireChannelManager } from "@/database/access"
import { channelMembersTable } from "@/database/schema"

const repository = createCrudRepository(
  "channel member",
  {
    table: channelMembersTable,
    keys: [
      crudKey("channelId", channelMembersTable.channelId),
      crudKey("userId", channelMembersTable.userId),
    ],
    createFields: ["channelId", "userId", "role"],
    updateFields: ["role"],
    orderBy: channelMembersTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: async (row, actor) => {
      if (actor.isAdmin || row.userId === actor.userId) return
      await requireChannelManager(value(row, "channelId"), actor)
    },
    create: async (payload, actor) =>
      requireChannelManager(value(payload, "channelId"), actor),
    mutate: async (row, actor) =>
      requireChannelManager(value(row, "channelId"), actor),
  }
)

export async function rawListChannelMembers(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetChannelMember(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateChannelMember(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateChannelMember(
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

export async function rawDeleteChannelMember(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
