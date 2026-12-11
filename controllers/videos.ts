import type { Event } from "@/modules/utils/interface"
import {
  rawCreateVideo as createVideoServices,
  rawDeleteVideo as deleteVideoServices,
  rawGetVideo as getVideoServices,
  rawGetPublicVideoById as getPublicVideoByIdServices,
  rawListVideoFeed as listVideoFeedServices,
  rawListVideos as listVideosServices,
  rawUpdateVideo as updateVideoServices,
} from "@/models/video"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"
import { videoType } from "@/database/schema"
import { CrudError } from "@/database/crud"

function parseVideoType(value: unknown) {
  if (value === undefined) return undefined
  if (
    typeof value !== "string" ||
    !videoType.enumValues.includes(
      value as (typeof videoType.enumValues)[number]
    )
  ) {
    throw new CrudError(
      400,
      "invalid_video_type",
      `type must be one of: ${videoType.enumValues.join(", ")}`
    )
  }
  return value as (typeof videoType.enumValues)[number]
}

export async function actListVideoFeed(context: Event) {
  try {
    return context.json(
      await listVideoFeedServices({
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
        type: parseVideoType(context.req.query("type")),
        channelHandle:
          typeof context.req.query("channel") === "string"
            ? context.req.query("channel")
            : undefined,
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetPublicVideo(context: Event) {
  try {
    const { id } = normalizeParams(context.req.param())
    return context.json(
      {
        data: await getPublicVideoByIdServices(id ?? ""),
      },
      200
    )
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_video_id") {
      return context.json({ error: error.message }, 400)
    }
    if (error instanceof Error && error.message === "video_not_found") {
      return context.json({ error: error.message }, 404)
    }
    throw error
  }
}

export async function actListVideos(context: Event) {
  try {
    return context.json(
      await listVideosServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideo(context: Event) {
  try {
    return context.json(
      {
        data: await getVideoServices(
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

export async function actCreateVideo(context: Event) {
  try {
    return context.json(
      {
        data: await createVideoServices(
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

export async function actUpdateVideo(context: Event) {
  try {
    return context.json(
      {
        data: await updateVideoServices(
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

export async function actDeleteVideo(context: Event) {
  try {
    return context.json(
      {
        data: await deleteVideoServices(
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
