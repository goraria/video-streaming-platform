import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateCommentReport as createCommentReportServices,
  rawDeleteCommentReportManagement as deleteCommentReportServices,
  rawGetCommentReport as getCommentReportServices,
  rawListCommentReports as listCommentReportsServices,
  rawUpdateCommentReportManagement as updateCommentReportServices,
} from "@/models/comment-report"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListCommentReports(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listCommentReportsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetCommentReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getCommentReportServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actCreateCommentReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createCommentReportServices(
          await resolveActor(context),
          await context.req.json()
        ),
      },
      201
    )
  } catch (error) {
    throw error
  }
}

export async function actUpdateCommentReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateCommentReportServices(
          await resolveActor(context),
          normalizeParams(context.req.param()),
          await context.req.json()
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actDeleteCommentReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteCommentReportServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}
