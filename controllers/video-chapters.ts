import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoChapter as createVideoChapterServices,
  rawDeleteVideoChapter as deleteVideoChapterServices,
  rawGetVideoChapter as getVideoChapterServices,
  rawListVideoChapters as listVideoChaptersServices,
  rawUpdateVideoChapter as updateVideoChapterServices,
} from "@/models/video-chapter"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoChapters(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoChaptersServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoChapter(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoChapterServices(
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

export async function actCreateVideoChapter(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoChapterServices(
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

export async function actUpdateVideoChapter(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoChapterServices(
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

export async function actDeleteVideoChapter(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoChapterServices(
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
