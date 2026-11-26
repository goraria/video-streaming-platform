import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateEpisode as createEpisodeServices,
  rawDeleteEpisode as deleteEpisodeServices,
  rawGetEpisode as getEpisodeServices,
  rawListEpisodes as listEpisodesServices,
  rawUpdateEpisode as updateEpisodeServices,
} from "@/models/episode"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListEpisodes(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listEpisodesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetEpisode(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getEpisodeServices(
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

export async function actCreateEpisode(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createEpisodeServices(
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

export async function actUpdateEpisode(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateEpisodeServices(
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

export async function actDeleteEpisode(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteEpisodeServices(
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
