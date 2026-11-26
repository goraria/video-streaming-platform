import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireAdmin,
} from "@/database/crud"
import { tagsTable } from "@/database/schema"

const repository = createCrudRepository(
  "tag",
  {
    table: tagsTable,
    keys: [crudKey("id", tagsTable.id)],
    createFields: ["name", "slug"],
    updateFields: ["name", "slug"],
    orderBy: tagsTable.createdAt,
  },
  {
    create: (_payload, actor) => requireAdmin(actor),
    mutate: (_row, actor) => requireAdmin(actor),
  }
)

export async function rawListTags(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetTag(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateTagManagement(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateTagManagement(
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

export async function rawDeleteTagManagement(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
