import {
  createCrudRepository,
  crudKey,
  type CrudActor,
  type CrudListOptions,
  requireAdmin,
  requireOwnedField,
} from "@/database/crud"
import { commentReportsTable } from "@/database/schema"

const repository = createCrudRepository(
  "comment report",
  {
    table: commentReportsTable,
    keys: [crudKey("id", commentReportsTable.id)],
    createFields: ["commentId", "reporterUserId", "reason", "description"],
    updateFields: [
      "reason",
      "description",
      "status",
      "reviewedByUserId",
      "reviewedAt",
    ],
    dateFields: ["reviewedAt"],
    orderBy: commentReportsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: (row, actor) => {
      if (row.reporterUserId === actor.userId || actor.isAdmin) return
      requireAdmin(actor)
    },
    create: (payload, actor) =>
      requireOwnedField(payload, "reporterUserId", actor),
    mutate: (_row, actor) => requireAdmin(actor),
  }
)

export async function rawListCommentReports(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetCommentReport(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreateCommentReport(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdateCommentReportManagement(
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

export async function rawDeleteCommentReportManagement(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
