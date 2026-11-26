import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoReport as createVideoReportServices,
  rawDeleteVideoReport as deleteVideoReportServices,
  rawGetVideoReport as getVideoReportServices,
  rawListVideoReports as listVideoReportsServices,
  rawUpdateVideoReport as updateVideoReportServices,
} from "@/models/video-report"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoReports(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoReportsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoReportServices(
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

export async function actCreateVideoReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoReportServices(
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

export async function actUpdateVideoReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoReportServices(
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

export async function actDeleteVideoReport(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoReportServices(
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
