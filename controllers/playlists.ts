import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreatePlaylist as createPlaylistServices,
  rawDeletePlaylist as deletePlaylistServices,
  rawGetPlaylist as getPlaylistServices,
  rawListPlaylists as listPlaylistsServices,
  rawUpdatePlaylist as updatePlaylistServices,
} from "@/models/playlist"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListPlaylists(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listPlaylistsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetPlaylist(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getPlaylistServices(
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

export async function actCreatePlaylist(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createPlaylistServices(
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

export async function actUpdatePlaylist(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updatePlaylistServices(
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

export async function actDeletePlaylist(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deletePlaylistServices(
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
