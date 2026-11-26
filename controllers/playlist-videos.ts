import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreatePlaylistVideo as createPlaylistVideoServices,
  rawDeletePlaylistVideo as deletePlaylistVideoServices,
  rawGetPlaylistVideo as getPlaylistVideoServices,
  rawListPlaylistVideos as listPlaylistVideosServices,
  rawUpdatePlaylistVideo as updatePlaylistVideoServices,
} from "@/models/playlist-video"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListPlaylistVideos(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listPlaylistVideosServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetPlaylistVideo(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getPlaylistVideoServices(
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

export async function actCreatePlaylistVideo(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createPlaylistVideoServices(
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

export async function actUpdatePlaylistVideo(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updatePlaylistVideoServices(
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

export async function actDeletePlaylistVideo(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deletePlaylistVideoServices(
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
