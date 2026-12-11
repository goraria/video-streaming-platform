import type { Event } from "@/modules/utils/interface"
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

export async function actListSeries(context: Event) {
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

export async function actGetSeries(context: Event) {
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

export async function actCreateSeries(context: Event) {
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

export async function actUpdateSeries(context: Event) {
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

export async function actDeleteSeries(context: Event) {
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
