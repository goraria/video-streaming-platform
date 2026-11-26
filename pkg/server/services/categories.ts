import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireAdmin,
} from "@/database/crud"
import { categoriesTable } from "@/database/schema"

const repository = createCrudRepository(
  "category",
  {
    table: categoriesTable,
    keys: [crudKey("id", categoriesTable.id)],
    createFields: [
      "parentId",
      "type",
      "name",
      "slug",
      "description",
      "imageUrl",
      "position",
      "isActive",
    ],
    updateFields: [
      "parentId",
      "type",
      "name",
      "slug",
      "description",
      "imageUrl",
      "position",
      "isActive",
    ],
    orderBy: categoriesTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    create: (_payload, actor) => requireAdmin(actor),
    mutate: (_row, actor) => requireAdmin(actor),
  }
)

export async function listCategories(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getCategory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createCategory(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateCategory(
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

export async function deleteCategory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
