import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateChannel as createChannelServices,
  rawDeleteChannel as deleteChannelServices,
  rawGetChannel as getChannelServices,
  rawGetMyChannel as getMyChannelServices,
  rawGetPublicChannelByHandle as getPublicChannelByHandleServices,
  rawListChannels as listChannelsServices,
  rawUpdateChannel as updateChannelServices,
} from "@/models/channel"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actGetMyChannel(context: Context<ApiEnv>) {
  try {
    const actor = await resolveActor(context)
    return context.json({ data: await getMyChannelServices(actor.userId) }, 200)
  } catch (error) {
    if (error instanceof Error && error.message === "channel_not_found") {
      return context.json({ error: error.message }, 404)
    }
    throw error
  }
}

export async function actGetPublicChannelByHandle(context: Context<ApiEnv>) {
  try {
    const { handle } = normalizeParams(context.req.param())

    if (!handle) {
      return context.json({ error: "channel_handle_required" }, 400)
    }

    return context.json(
      {
        data: await getPublicChannelByHandleServices(handle),
      },
      200
    )
  } catch (error) {
    if (error instanceof Error && error.message === "channel_not_found") {
      return context.json({ error: error.message }, 404)
    }
    throw error
  }
}

export async function actListChannels(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listChannelsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetChannel(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getChannelServices(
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

export async function actCreateChannel(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createChannelServices(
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

export async function actUpdateChannel(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateChannelServices(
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

export async function actDeleteChannel(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteChannelServices(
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
