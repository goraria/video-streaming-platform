import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateSeries as createSeriesServices,
  rawDeleteSeries as deleteSeriesServices,
  rawGetSeries as getSeriesServices,
  rawListSeries as listSeriesServices,
  rawUpdateSeries as updateSeriesServices,
} from "@/models/series"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListSeries(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listSeriesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetSeries(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getSeriesServices(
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

export async function actCreateSeries(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createSeriesServices(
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

export async function actUpdateSeries(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateSeriesServices(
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

export async function actDeleteSeries(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteSeriesServices(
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
