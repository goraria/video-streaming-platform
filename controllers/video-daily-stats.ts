import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoDailyStat as createVideoDailyStatServices,
  rawDeleteVideoDailyStat as deleteVideoDailyStatServices,
  rawGetVideoDailyStat as getVideoDailyStatServices,
  rawListVideoDailyStats as listVideoDailyStatsServices,
  rawUpdateVideoDailyStat as updateVideoDailyStatServices,
} from "@/models/video-daily-stat"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoDailyStats(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoDailyStatsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoDailyStat(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoDailyStatServices(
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

export async function actCreateVideoDailyStat(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoDailyStatServices(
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

export async function actUpdateVideoDailyStat(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoDailyStatServices(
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

export async function actDeleteVideoDailyStat(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoDailyStatServices(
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
