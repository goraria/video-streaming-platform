import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateSeriesCategory as createSeriesCategoryServices,
  rawDeleteSeriesCategory as deleteSeriesCategoryServices,
  rawGetSeriesCategory as getSeriesCategoryServices,
  rawListSeriesCategories as listSeriesCategoriesServices,
  rawUpdateSeriesCategory as updateSeriesCategoryServices,
} from "@/models/series-category"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListSeriesCategories(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listSeriesCategoriesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetSeriesCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getSeriesCategoryServices(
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

export async function actCreateSeriesCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createSeriesCategoryServices(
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

export async function actUpdateSeriesCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateSeriesCategoryServices(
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

export async function actDeleteSeriesCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteSeriesCategoryServices(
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
