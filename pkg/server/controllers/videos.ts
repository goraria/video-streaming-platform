import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createVideo,
  deleteVideo,
  getVideo,
  getPublicVideoById,
  listVideoFeed,
  listVideos,
  updateVideo,
} from "@/services/videos"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"
import { videoType } from "@/database/schema"
import { CrudError } from "@/database/crud"

function parseVideoType(value: unknown) {
  if (value === undefined) return undefined
  if (
    typeof value !== "string" ||
    !videoType.enumValues.includes(value as (typeof videoType.enumValues)[number])
  ) {
    throw new CrudError(
      400,
      "invalid_video_type",
      `type must be one of: ${videoType.enumValues.join(", ")}`
    )
  }
  return value as (typeof videoType.enumValues)[number]
}

export async function listVideoFeedController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideoFeed({
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
        type: parseVideoType(request.query.type),
        channelHandle:
          typeof request.query.channel === "string"
            ? request.query.channel
            : undefined,
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getPublicVideoController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const { id } = normalizeParams(request.params)
    return response.status(200).json({
      data: await getPublicVideoById(id ?? ""),
    })
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_video_id") {
      return response.status(400).json({ error: error.message })
    }
    if (error instanceof Error && error.message === "video_not_found") {
      return response.status(404).json({ error: error.message })
    }
    return sendControllerError(error, response, next)
  }
}

export async function listVideosController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideos(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getVideoController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getVideo(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createVideoController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createVideo(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateVideoController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateVideo(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteVideoController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteVideo(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
