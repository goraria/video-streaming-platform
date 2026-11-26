import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateSeason as createSeasonServices,
  rawDeleteSeason as deleteSeasonServices,
  rawGetSeason as getSeasonServices,
  rawListSeasons as listSeasonsServices,
  rawUpdateSeason as updateSeasonServices,
} from "@/models/season"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListSeasons(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listSeasonsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetSeason(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getSeasonServices(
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

export async function actCreateSeason(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createSeasonServices(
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

export async function actUpdateSeason(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateSeasonServices(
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

export async function actDeleteSeason(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteSeasonServices(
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
