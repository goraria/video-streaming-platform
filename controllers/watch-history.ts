import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateWatchHistory as createWatchHistoryServices,
  rawDeleteWatchHistory as deleteWatchHistoryServices,
  rawGetWatchHistory as getWatchHistoryServices,
  rawListWatchHistory as listWatchHistoryServices,
  rawUpdateWatchHistory as updateWatchHistoryServices,
} from "@/models/watch-history"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListWatchHistory(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listWatchHistoryServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetWatchHistory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getWatchHistoryServices(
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

export async function actCreateWatchHistory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createWatchHistoryServices(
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

export async function actUpdateWatchHistory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateWatchHistoryServices(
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

export async function actDeleteWatchHistory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteWatchHistoryServices(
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
