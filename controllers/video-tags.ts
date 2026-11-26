import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoTag as createVideoTagServices,
  rawDeleteVideoTag as deleteVideoTagServices,
  rawGetVideoTag as getVideoTagServices,
  rawListVideoTags as listVideoTagsServices,
  rawUpdateVideoTag as updateVideoTagServices,
} from "@/models/video-tag"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoTags(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoTagsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoTagServices(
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

export async function actCreateVideoTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoTagServices(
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

export async function actUpdateVideoTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoTagServices(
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

export async function actDeleteVideoTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoTagServices(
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
