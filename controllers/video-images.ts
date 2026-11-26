import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoImage as createVideoImageServices,
  rawDeleteVideoImage as deleteVideoImageServices,
  rawGetVideoImage as getVideoImageServices,
  rawListVideoImages as listVideoImagesServices,
  rawUpdateVideoImage as updateVideoImageServices,
} from "@/models/video-image"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoImages(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoImagesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoImage(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoImageServices(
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

export async function actCreateVideoImage(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoImageServices(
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

export async function actUpdateVideoImage(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoImageServices(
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

export async function actDeleteVideoImage(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoImageServices(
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
