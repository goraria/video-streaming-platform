import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  value,
} from "@/database/crud"
import { requireSeriesManager, requireSeriesViewer } from "@/database/access"
import { seriesCategoriesTable } from "@/database/schema"

const repository = createCrudRepository(
  "series category",
  {
    table: seriesCategoriesTable,
    keys: [
      crudKey("seriesId", seriesCategoriesTable.seriesId),
      crudKey("categoryId", seriesCategoriesTable.categoryId),
    ],
    createFields: ["seriesId", "categoryId", "isPrimary"],
    updateFields: ["isPrimary"],
    orderBy: seriesCategoriesTable.createdAt,
  },
  {
    read: async (row, actor) =>
      requireSeriesViewer(value(row, "seriesId"), actor),
    create: async (payload, actor) =>
      requireSeriesManager(value(payload, "seriesId"), actor),
    mutate: async (row, actor) =>
      requireSeriesManager(value(row, "seriesId"), actor),
  }
)

export async function rawListSeriesCategories(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetSeriesCategory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateSeriesCategory(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateSeriesCategory(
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

export async function rawDeleteSeriesCategory(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
